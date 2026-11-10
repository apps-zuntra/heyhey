-- Run in Supabase SQL Editor. Run files in numeric order.

-- ===== 20261026_billing_foundation =====
-- Stripe subscription state. Stripe remains the source of payment truth;
-- this table is a webhook-maintained projection used for entitlement checks.
BEGIN;

CREATE TABLE IF NOT EXISTS zuntra_subscriptions (
  workspace_id TEXT PRIMARY KEY REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'starter' CHECK (plan IN ('starter','pro','team','enterprise')),
  status TEXT NOT NULL DEFAULT 'inactive',
  billing_interval TEXT CHECK (billing_interval IS NULL OR billing_interval IN ('month','year')),
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  seat_limit INT NOT NULL DEFAULT 1 CHECK (seat_limit > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS zuntra_billing_events (
  stripe_event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE zuntra_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_billing_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS deny_all ON zuntra_subscriptions;
DROP POLICY IF EXISTS deny_all ON zuntra_billing_events;
CREATE POLICY deny_all ON zuntra_subscriptions FOR ALL TO anon,authenticated USING(false) WITH CHECK(false);
CREATE POLICY deny_all ON zuntra_billing_events FOR ALL TO anon,authenticated USING(false) WITH CHECK(false);
REVOKE ALL ON zuntra_subscriptions,zuntra_billing_events FROM PUBLIC,anon,authenticated;

INSERT INTO zuntra_subscriptions(workspace_id,plan,status,seat_limit)
SELECT id, CASE plan_tier WHEN 'pro' THEN 'pro' WHEN 'enterprise' THEN 'enterprise' ELSE 'starter' END,
       CASE WHEN plan_tier IN ('pro','enterprise') THEN 'legacy' ELSE 'inactive' END,
       GREATEST(card_limit,1)
  FROM zuntra_workspaces
ON CONFLICT(workspace_id) DO NOTHING;

CREATE OR REPLACE FUNCTION zuntra_get_billing_summary(p_token TEXT,p_workspace_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE s zuntra_subscriptions%ROWTYPE;
BEGIN
  PERFORM zuntra_require_workspace(p_token,p_workspace_id,'member');
  SELECT * INTO s FROM zuntra_subscriptions WHERE workspace_id=p_workspace_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('workspace_id',p_workspace_id,'plan','starter','status','inactive','seat_limit',1,'configured',false); END IF;
  RETURN jsonb_build_object('workspace_id',s.workspace_id,'plan',s.plan,'status',s.status,'billing_interval',s.billing_interval,'current_period_end',s.current_period_end,'cancel_at_period_end',s.cancel_at_period_end,'seat_limit',s.seat_limit,'configured',s.stripe_customer_id IS NOT NULL);
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_billing_context(p_token TEXT,p_workspace_id TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE uid UUID; customer TEXT; account_email TEXT;
BEGIN
  PERFORM zuntra_require_workspace(p_token,p_workspace_id,'owner');
  uid := zuntra_require_user(p_token);
  SELECT email INTO account_email FROM zuntra_user_accounts WHERE id=uid;
  SELECT stripe_customer_id INTO customer FROM zuntra_subscriptions WHERE workspace_id=p_workspace_id;
  RETURN jsonb_build_object('workspace_id',p_workspace_id,'email',account_email,'stripe_customer_id',customer);
END;
$$;

REVOKE ALL ON FUNCTION zuntra_get_billing_summary(TEXT,TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION zuntra_billing_context(TEXT,TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_get_billing_summary(TEXT,TEXT) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION zuntra_billing_context(TEXT,TEXT) TO anon,authenticated;

COMMIT;

-- ===== 20261026_contact_pipeline =====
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

-- ===== 20261027_account_deletion =====
-- User-initiated account deletion. Owned workspaces and their records cascade
-- through the existing foreign keys. Active paid subscriptions must be ended first.
BEGIN;

CREATE OR REPLACE FUNCTION zuntra_delete_account(p_token TEXT,p_password TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE uid UUID; account zuntra_user_accounts%ROWTYPE; has_active_billing BOOLEAN := false;
BEGIN
  uid := zuntra_require_user(p_token);
  SELECT * INTO account FROM zuntra_user_accounts WHERE id=uid FOR UPDATE;
  IF account.id IS NULL OR account.password_hash <> extensions.crypt(p_password,account.password_hash) THEN
    RAISE EXCEPTION 'Your password was not accepted.' USING ERRCODE='42501';
  END IF;
  IF to_regclass('public.zuntra_subscriptions') IS NOT NULL THEN
    EXECUTE $q$SELECT EXISTS(
      SELECT 1 FROM zuntra_subscriptions s JOIN zuntra_workspaces w ON w.id=s.workspace_id
       WHERE w.zuntra_owner_id=$1 AND s.status IN ('active','trialing','past_due') AND NOT s.cancel_at_period_end
    )$q$ INTO has_active_billing USING uid;
  END IF;
  IF has_active_billing THEN RAISE EXCEPTION 'Cancel the active subscription from Plan & usage before deleting this account.'; END IF;
  DELETE FROM zuntra_user_accounts WHERE id=uid;
END;
$$;

REVOKE ALL ON FUNCTION zuntra_delete_account(TEXT,TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_delete_account(TEXT,TEXT) TO anon,authenticated;
COMMIT;

-- ===== 20261028_lead_assignment_guard =====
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

-- ===== 20261029_contact_requests =====
-- Migration: 20261029_contact_requests.sql
-- Inbound contact and inquiry storage with server validation and rate limiting.

CREATE TABLE IF NOT EXISTS zuntra_contact_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  source_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Deny-by-default Row Level Security (no direct client table access)
ALTER TABLE zuntra_contact_requests ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION zuntra_submit_contact_request(
  p_name TEXT,
  p_email TEXT,
  p_company TEXT DEFAULT '',
  p_subject TEXT DEFAULT '',
  p_message TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_name TEXT;
  v_email TEXT;
  v_company TEXT;
  v_subject TEXT;
  v_message TEXT;
  v_headers TEXT;
  v_source_ip TEXT := NULL;
  v_recent_count INT;
BEGIN
  -- Extract client source IP if request.headers is available from PostgREST
  v_headers := current_setting('request.headers', true);
  IF v_headers IS NOT NULL AND v_headers <> '' THEN
    BEGIN
      v_source_ip := (v_headers::json->>'x-forwarded-for');
      IF v_source_ip IS NOT NULL THEN
        v_source_ip := trim(split_part(v_source_ip, ',', 1));
      END IF;
    EXCEPTION WHEN OTHERS THEN
      v_source_ip := NULL;
    END;
  END IF;

  v_name := trim(coalesce(p_name, ''));
  v_email := lower(trim(coalesce(p_email, '')));
  v_company := trim(coalesce(p_company, ''));
  v_subject := trim(coalesce(p_subject, ''));
  v_message := trim(coalesce(p_message, ''));

  -- Validation: name length 1 to 120
  IF length(v_name) < 1 OR length(v_name) > 120 THEN
    RAISE EXCEPTION 'Name must be between 1 and 120 characters.' USING ERRCODE = 'P0001';
  END IF;

  -- Validation: email format & length 3 to 254
  IF length(v_email) < 3 OR length(v_email) > 254 OR v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN
    RAISE EXCEPTION 'Please provide a valid email address.' USING ERRCODE = 'P0001';
  END IF;

  -- Validation: company max 120
  IF length(v_company) > 120 THEN
    RAISE EXCEPTION 'Company name must not exceed 120 characters.' USING ERRCODE = 'P0001';
  END IF;

  -- Validation: subject max 200
  IF length(v_subject) > 200 THEN
    RAISE EXCEPTION 'Subject must not exceed 200 characters.' USING ERRCODE = 'P0001';
  END IF;

  -- Validation: message length 10 to 4000
  IF length(v_message) < 10 THEN
    RAISE EXCEPTION 'Message must be at least 10 characters long.' USING ERRCODE = 'P0001';
  END IF;
  IF length(v_message) > 4000 THEN
    RAISE EXCEPTION 'Message must not exceed 4000 characters.' USING ERRCODE = 'P0001';
  END IF;

  -- Rate limiting: max 5 requests per hour from the same source IP
  IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
    SELECT count(*) INTO v_recent_count
    FROM zuntra_contact_requests
    WHERE source_ip = v_source_ip
      AND created_at > now() - INTERVAL '1 hour';

    IF v_recent_count >= 5 THEN
      RAISE EXCEPTION 'Too many contact requests from this source. Please try again later.' USING ERRCODE = 'P0001';
    END IF;
  ELSE
    -- Fallback rate limit by email when IP is not passed in headers
    SELECT count(*) INTO v_recent_count
    FROM zuntra_contact_requests
    WHERE email = v_email
      AND created_at > now() - INTERVAL '1 hour';

    IF v_recent_count >= 5 THEN
      RAISE EXCEPTION 'Too many contact requests from this email. Please try again later.' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  INSERT INTO zuntra_contact_requests (name, email, company, subject, message, source_ip)
  VALUES (v_name, v_email, v_company, v_subject, v_message, v_source_ip);

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION zuntra_submit_contact_request(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_submit_contact_request(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
