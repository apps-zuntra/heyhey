-- Merge two contacts that are the same person. The kept contact fills its blanks from the other, notes and tags are
-- combined, and the other goes to the trash (restorable for 30 days). Nothing is deleted.
BEGIN;

ALTER TABLE zuntra_lead_activities DROP CONSTRAINT IF EXISTS zuntra_lead_activities_action_check;
ALTER TABLE zuntra_lead_activities ADD CONSTRAINT zuntra_lead_activities_action_check
  CHECK (action IN ('created','status_changed','note_updated','assigned','follow_up_set','archived','restored','merged'));

CREATE OR REPLACE FUNCTION zuntra_merge_leads(p_token TEXT, p_org_id TEXT, p_keep_id BIGINT, p_remove_id BIGINT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_uid UUID;
  k zuntra_leads%ROWTYPE;
  r zuntra_leads%ROWTYPE;
BEGIN
  PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
  v_uid := zuntra_require_user(p_token);
  IF p_keep_id = p_remove_id THEN RAISE EXCEPTION 'Choose two different contacts.'; END IF;

  SELECT l.* INTO k FROM zuntra_leads l JOIN zuntra_cards c ON c.id = l.card_id
   WHERE l.id = p_keep_id AND c.org_id = p_org_id AND l.deleted_at IS NULL FOR UPDATE OF l;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contact not found or access denied.' USING ERRCODE='42501'; END IF;
  SELECT l.* INTO r FROM zuntra_leads l JOIN zuntra_cards c ON c.id = l.card_id
   WHERE l.id = p_remove_id AND c.org_id = p_org_id AND l.deleted_at IS NULL FOR UPDATE OF l;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contact not found or access denied.' USING ERRCODE='42501'; END IF;

  UPDATE zuntra_leads SET
    contact_phone = CASE WHEN COALESCE(k.contact_phone,'') = '' THEN r.contact_phone ELSE k.contact_phone END,
    contact_company = CASE WHEN COALESCE(k.contact_company,'') = '' THEN r.contact_company ELSE k.contact_company END,
    contact_note = left(btrim(concat_ws(E'\n\n', NULLIF(k.contact_note,''), NULLIF(r.contact_note,''))), 4000),
    tags = (SELECT COALESCE(jsonb_agg(DISTINCT t), '[]'::jsonb) FROM jsonb_array_elements(COALESCE(k.tags,'[]'::jsonb) || COALESCE(r.tags,'[]'::jsonb)) t),
    next_follow_up_at = CASE WHEN k.next_follow_up_at IS NULL THEN r.next_follow_up_at WHEN r.next_follow_up_at IS NULL THEN k.next_follow_up_at ELSE LEAST(k.next_follow_up_at, r.next_follow_up_at) END,
    updated_at = now()
  WHERE id = p_keep_id;

  UPDATE zuntra_leads SET deleted_at = now(), updated_at = now() WHERE id = p_remove_id;
  INSERT INTO zuntra_lead_activities(lead_id, actor_user_id, action, details) VALUES (p_keep_id, v_uid, 'merged', jsonb_build_object('merged_id', p_remove_id));
  INSERT INTO zuntra_lead_activities(lead_id, actor_user_id, action, details) VALUES (p_remove_id, v_uid, 'archived', jsonb_build_object('merged_into', p_keep_id));
END;
$$;

REVOKE ALL ON FUNCTION zuntra_merge_leads(TEXT, TEXT, BIGINT, BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION zuntra_merge_leads(TEXT, TEXT, BIGINT, BIGINT) TO anon, authenticated;

COMMIT;
