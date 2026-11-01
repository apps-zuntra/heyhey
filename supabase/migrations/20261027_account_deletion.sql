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
