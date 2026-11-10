-- Contacts may only be assigned to active members of the same workspace.
-- Previously any user UUID was accepted. Re-creates zuntra_update_lead with that guard; grants are unchanged.
BEGIN;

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
  IF p_changes ? 'assigned_user_id' AND NULLIF(p_changes->>'assigned_user_id','') IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM zuntra_workspace_members m
     WHERE m.workspace_id = p_org_id AND m.user_id = (p_changes->>'assigned_user_id')::uuid AND m.status = 'active'
  ) THEN RAISE EXCEPTION 'Contacts can only be assigned to active members of this workspace.' USING ERRCODE='42501'; END IF;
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

REVOKE ALL ON FUNCTION zuntra_update_lead(TEXT,TEXT,BIGINT,JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_update_lead(TEXT,TEXT,BIGINT,JSONB) TO anon,authenticated;

COMMIT;
