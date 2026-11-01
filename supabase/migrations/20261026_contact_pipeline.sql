-- Additive contact pipeline for the custom-token Zuntra schema.
-- Preserves every existing lead and keeps raw tables deny-by-default.
BEGIN;

ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new';
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS tags JSONB NOT NULL DEFAULT '[]';
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS assigned_user_id UUID REFERENCES zuntra_user_accounts(id) ON DELETE SET NULL;
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS next_follow_up_at TIMESTAMPTZ;
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'zuntra_leads_status_check') THEN
    ALTER TABLE zuntra_leads ADD CONSTRAINT zuntra_leads_status_check
      CHECK (status IN ('new','contacted','qualified','won','lost'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_zuntra_leads_status ON zuntra_leads(status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_zuntra_leads_deleted ON zuntra_leads(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_zuntra_leads_follow_up ON zuntra_leads(next_follow_up_at) WHERE deleted_at IS NULL AND next_follow_up_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS zuntra_lead_activities (
  id BIGSERIAL PRIMARY KEY,
  lead_id BIGINT NOT NULL REFERENCES zuntra_leads(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES zuntra_user_accounts(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('created','status_changed','note_updated','assigned','follow_up_set','archived','restored')),
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_zuntra_lead_activities_lead ON zuntra_lead_activities(lead_id, created_at DESC);

ALTER TABLE zuntra_lead_activities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS deny_all ON zuntra_lead_activities;
CREATE POLICY deny_all ON zuntra_lead_activities FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
REVOKE ALL ON zuntra_lead_activities FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION zuntra_update_lead(
  p_token TEXT,
  p_org_id TEXT,
  p_lead_id BIGINT,
  p_changes JSONB
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_uid UUID;
  v_old zuntra_leads%ROWTYPE;
  v_status TEXT;
BEGIN
  PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
  v_uid := zuntra_require_user(p_token);
  SELECT l.* INTO v_old FROM zuntra_leads l
    JOIN zuntra_cards c ON c.id = l.card_id
   WHERE l.id = p_lead_id AND c.org_id = p_org_id AND l.deleted_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contact not found or access denied.' USING ERRCODE='42501'; END IF;

  v_status := COALESCE(p_changes->>'status', v_old.status);
  IF v_status NOT IN ('new','contacted','qualified','won','lost') THEN RAISE EXCEPTION 'Choose a valid contact status.'; END IF;
  IF p_changes ? 'tags' AND jsonb_typeof(p_changes->'tags') <> 'array' THEN RAISE EXCEPTION 'Tags must be an array.'; END IF;

  UPDATE zuntra_leads SET
    status = v_status,
    contact_note = CASE WHEN p_changes ? 'note' THEN left(COALESCE(p_changes->>'note',''), 4000) ELSE contact_note END,
    tags = CASE WHEN p_changes ? 'tags' THEN p_changes->'tags' ELSE tags END,
    next_follow_up_at = CASE WHEN p_changes ? 'next_follow_up_at' THEN NULLIF(p_changes->>'next_follow_up_at','')::timestamptz ELSE next_follow_up_at END,
    assigned_user_id = CASE WHEN p_changes ? 'assigned_user_id' THEN NULLIF(p_changes->>'assigned_user_id','')::uuid ELSE assigned_user_id END,
    updated_at = now()
  WHERE id = p_lead_id;

  IF v_status IS DISTINCT FROM v_old.status THEN
    INSERT INTO zuntra_lead_activities(lead_id,actor_user_id,action,details) VALUES(p_lead_id,v_uid,'status_changed',jsonb_build_object('from',v_old.status,'to',v_status));
  END IF;
  IF p_changes ? 'note' AND COALESCE(p_changes->>'note','') IS DISTINCT FROM v_old.contact_note THEN
    INSERT INTO zuntra_lead_activities(lead_id,actor_user_id,action) VALUES(p_lead_id,v_uid,'note_updated');
  END IF;
  IF p_changes ? 'next_follow_up_at' THEN
    INSERT INTO zuntra_lead_activities(lead_id,actor_user_id,action,details) VALUES(p_lead_id,v_uid,'follow_up_set',jsonb_build_object('at',p_changes->>'next_follow_up_at'));
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_archive_lead(p_token TEXT, p_org_id TEXT, p_lead_id BIGINT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_uid UUID;
BEGIN
  PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
  v_uid := zuntra_require_user(p_token);
  UPDATE zuntra_leads l SET deleted_at=now(),updated_at=now()
   WHERE l.id=p_lead_id AND l.deleted_at IS NULL
     AND EXISTS(SELECT 1 FROM zuntra_cards c WHERE c.id=l.card_id AND c.org_id=p_org_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Contact not found or access denied.' USING ERRCODE='42501'; END IF;
  INSERT INTO zuntra_lead_activities(lead_id,actor_user_id,action) VALUES(p_lead_id,v_uid,'archived');
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_restore_lead(p_token TEXT, p_org_id TEXT, p_lead_id BIGINT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_uid UUID;
BEGIN
  PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
  v_uid := zuntra_require_user(p_token);
  UPDATE zuntra_leads l SET deleted_at=NULL,updated_at=now()
   WHERE l.id=p_lead_id AND l.deleted_at > now() - interval '30 days'
     AND EXISTS(SELECT 1 FROM zuntra_cards c WHERE c.id=l.card_id AND c.org_id=p_org_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'This contact cannot be restored.'; END IF;
  INSERT INTO zuntra_lead_activities(lead_id,actor_user_id,action) VALUES(p_lead_id,v_uid,'restored');
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_lead_activities(p_token TEXT, p_org_id TEXT, p_lead_id BIGINT)
RETURNS SETOF zuntra_lead_activities LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
  RETURN QUERY SELECT a.* FROM zuntra_lead_activities a
    JOIN zuntra_leads l ON l.id=a.lead_id JOIN zuntra_cards c ON c.id=l.card_id
   WHERE a.lead_id=p_lead_id AND c.org_id=p_org_id ORDER BY a.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION zuntra_update_lead(TEXT,TEXT,BIGINT,JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION zuntra_archive_lead(TEXT,TEXT,BIGINT) FROM PUBLIC;
REVOKE ALL ON FUNCTION zuntra_restore_lead(TEXT,TEXT,BIGINT) FROM PUBLIC;
REVOKE ALL ON FUNCTION zuntra_list_lead_activities(TEXT,TEXT,BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_update_lead(TEXT,TEXT,BIGINT,JSONB) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION zuntra_archive_lead(TEXT,TEXT,BIGINT) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION zuntra_restore_lead(TEXT,TEXT,BIGINT) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION zuntra_list_lead_activities(TEXT,TEXT,BIGINT) TO anon,authenticated;

COMMIT;
