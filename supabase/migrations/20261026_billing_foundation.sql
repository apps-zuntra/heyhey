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
