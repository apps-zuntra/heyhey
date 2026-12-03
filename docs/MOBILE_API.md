# Backend API reference for the mobile app

One Supabase project, one account, one database, shared by web and mobile. **Everything is called through the Supabase client**; there is no separate REST server.

## Connection
- Base URL / anon key: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (web) - use the same values in the mobile app.
- Client: `createClient(url, anonKey)`; Postgres functions via `supabase.rpc(name, args)`; Edge Functions via `supabase.functions.invoke(name, {body})`.
- **Auth is custom, not Supabase Auth.** `zuntra_login` / `zuntra_register` / `zuntra_signin_with_code` return a session token. Pass it as `p_token` to almost every RPC. Do not use `supabase.auth`. See `src/lib/auth.tsx` and `src/lib/store-core.ts` for the web reference implementation.
- Use the **same account** on web and mobile: sign in with the same email/phone and the data is identical, since both read the same tables.
- Not yet implemented on web: Realtime sync. For live cross-device updates, subscribe to `postgres_changes` on `zuntra_cards`, `zuntra_leads`, `zuntra_card_events`.

## Edge Functions (`supabase.functions.invoke`)

| Function | Body | Purpose |
|---|---|---|
| `send-signin-code` | `{channel:"email"\|"phone", destination}` | Send a one-time sign-in code, then call RPC `zuntra_signin_with_code` |
| `send-phone-code` | `{phone, password, ...}` | Phone-first signup: send verification code |
| `send-phone-auth-code` | `{phone}` | Send a phone auth code |
| `send-verification` | see source | Email verification message |
| `scan-card` | `{workspaceId, image...}` | Business-card scanner (OCR to contact fields) |
| `card-claim` | `{action:"otp",token}` or `{action:"send_all",eventId}` | Event card claim flow |
| `create-checkout-session` | `{workspaceId, plan:"pro"\|"team", interval:"month"\|"year"}` | Stripe checkout |
| `create-portal-session` | `{workspaceId}` | Stripe billing portal |
| `google-wallet-pass` | `{slug}` | Google Wallet pass for a card |
| `upload-media` | `{folder, ext, data(base64)}` | Upload image |
| `cms-media-upload` | `{name,type,data}` | CMS only, not needed on mobile |
| `webhook-dispatch`, `stripe-webhook` | n/a | Server-triggered; do not call from the app |

## RPC functions (`supabase.rpc`)

Signatures are generated from `supabase/full_schema.sql` plus later migrations (later definitions win). "Access" = whether the app may call it (anon key + `p_token`). "server only" functions are called by Edge Functions, not the app.

### Auth & session

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_account_status` | `p_token TEXT` | `JSONB` | client-callable |
| `zuntra_change_email` | `p_token TEXT, p_password TEXT, p_new_email TEXT` | `TEXT` | server only (service_role) |
| `zuntra_change_password` | `p_token TEXT, p_old_password TEXT, p_new_password TEXT` | `VOID` | client-callable |
| `zuntra_claim_issue_otp` | `p_token TEXT` | `JSONB` | server only (service_role) |
| `zuntra_claim_verify_otp` | `p_token TEXT, p_otp TEXT` | `JSONB` | internal only |
| `zuntra_continue_with_phone` | `p_phone TEXT, p_code TEXT, p_full_name TEXT DEFAULT NULL` | `JSON` | client-callable |
| `zuntra_delete_account` | `p_token TEXT,p_password TEXT` | `VOID` | client-callable |
| `zuntra_delete_account_confirmed` | `p_token TEXT` | `VOID` | internal only |
| `zuntra_issue_email_verification` | `p_token TEXT` | `JSONB` | server only (service_role) |
| `zuntra_issue_phone_auth_code` | `p_phone TEXT` | `JSONB` | server only (service_role) |
| `zuntra_issue_phone_verification` | `p_token TEXT, p_password TEXT, p_phone TEXT` | `JSONB` | server only (service_role) |
| `zuntra_issue_signin_code` | `p_channel TEXT, p_destination TEXT` | `JSONB` | server only (service_role) |
| `zuntra_login` | `p_email TEXT, p_password TEXT` | `JSON` | client-callable |
| `zuntra_recover_account` | `p_email TEXT, p_recovery_code TEXT, p_new_password TEXT` | `JSON` | client-callable |
| `zuntra_register` | `p_email TEXT, p_password TEXT, p_full_name TEXT, p_avatar_url TEXT DEFAULT NULL` | `JSON` | client-callable |
| `zuntra_register_event` | `event_id TEXT, attendee_name TEXT, attendee_email TEXT, attendee_company TEXT DEFAULT '', ticket_type TEXT DEFAULT 'general'` | `JSONB` | client-callable |
| `zuntra_register_nfc_tag` | `p_token TEXT, p_card TEXT, p_label TEXT DEFAULT 'NFC card', p_uid TEXT DEFAULT NULL` | `JSONB` | client-callable |
| `zuntra_remove_phone` | `p_token TEXT, p_password TEXT` | `JSONB` | client-callable |
| `zuntra_session_user_id` | `p_token TEXT` | `UUID` | internal only |
| `zuntra_signin_with_code` | `p_channel TEXT, p_destination TEXT, p_code TEXT` | `JSON` | client-callable |
| `zuntra_signout` | `p_token TEXT` | `VOID` | client-callable |
| `zuntra_signout_all` | `p_token TEXT` | `VOID` | client-callable |
| `zuntra_validate_session` | `p_token TEXT` | `JSON` | client-callable |
| `zuntra_verify_email` | `p_token TEXT, p_code TEXT` | `JSONB` | client-callable |
| `zuntra_verify_phone` | `p_token TEXT, p_code TEXT` | `JSONB` | client-callable |

### Workspaces & team

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_create_department` | `p_token TEXT, p_org_id TEXT, p_name TEXT` | `TEXT` | client-callable |
| `zuntra_delete_department` | `p_token TEXT, p_dept_id TEXT, p_org_id TEXT` | `VOID` | client-callable |
| `zuntra_get_workspaces` | `p_token TEXT) RETURNS TABLE( id TEXT, zuntra_owner_id UUID, name TEXT, slug TEXT, purpose TEXT, logo_url TEXT, website TEXT, primary_color TEXT, secondary_color TEXT, default_bio TEXT, default_theme TEXT, plan_tier TEXT, card_limit INT, card_settings JSONB, created_at TIMESTAMPTZ, member_role TEXT ) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$ BEGIN RETURN QUERY SELECT w.*,m.role FROM zuntra_workspaces w JOIN zuntra_workspace_members m ON m.workspace_id=w.id WHERE m.user_id=zuntra_require_user(p_token) AND m.status='active' ORDER BY w.created_at, w.id; END; $$; CREATE OR REPLACE FUNCTION zuntra_create_workspace( p_token TEXT, p_name TEXT, p_slug TEXT, p_purpose TEXT DEFAULT 'business', p_primary_color TEXT DEFAULT '#CC785C', p_secondary_color TEXT DEFAULT '#D97706', p_default_theme TEXT DEFAULT 'ivory'` | `JSON` | client-callable |
| `zuntra_leave_workspace` | `p_token TEXT, p_workspace_id TEXT` | `VOID` | internal only |
| `zuntra_list_departments` | `p_token TEXT, p_org_id TEXT` | `SETOF zuntra_departments` | client-callable |
| `zuntra_list_members` | `p_token TEXT, p_workspace_id TEXT) RETURNS TABLE(id TEXT, workspace_id TEXT, user_id UUID, user_email TEXT, user_name TEXT, user_avatar TEXT, role TEXT, invited_at TIMESTAMPTZ, status TEXT) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$ BEGIN PERFORM zuntra_require_workspace(p_token,p_workspace_id,'admin'); RETURN QUERY SELECT m.id,m.workspace_id,m.user_id,m.email,COALESCE(a.full_name,''),COALESCE(a.avatar_url,''),m.role,m.invited_at,m.status FROM zuntra_workspace_members m LEFT JOIN zuntra_user_accounts a ON a.id=m.user_id WHERE m.workspace_id=p_workspace_id ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,m.invited_at; END; $$; CREATE OR REPLACE FUNCTION zuntra_invite_member(p_token TEXT,p_workspace_id TEXT,p_email TEXT,p_role TEXT` | `VOID` | client-callable |
| `zuntra_remove_member` | `p_token TEXT,p_workspace_id TEXT,p_member_id TEXT` | `VOID` | client-callable |
| `zuntra_update_member_role` | `p_token TEXT,p_workspace_id TEXT,p_member_id TEXT,p_role TEXT` | `VOID` | client-callable |
| `zuntra_update_workspace` | `p_token TEXT, p_workspace_id TEXT, p_changes JSONB` | `VOID` | client-callable |
| `zuntra_workspace_insights` | `p_token TEXT, p_org_id TEXT, p_days INT DEFAULT 30` | `JSONB` | internal only |

### Cards

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_can_use_card` | `p_user UUID, p_card TEXT` | `BOOLEAN` | internal only |
| `zuntra_cancel_nfc_transfer` | `p_token TEXT, p_tag UUID` | `VOID` | internal only |
| `zuntra_card_insights` | `p_token TEXT, p_card_id TEXT, p_days INT DEFAULT 30` | `JSONB` | internal only |
| `zuntra_claim_nfc_tag` | `p_token TEXT, p_transfer_code TEXT, p_tag_code TEXT DEFAULT NULL` | `JSONB` | internal only |
| `zuntra_create_card` | `p_token TEXT, p_org_id TEXT, p_data JSONB` | `TEXT` | client-callable |
| `zuntra_create_event_cards` | `p_token TEXT, p_event_id TEXT` | `JSONB` | client-callable |
| `zuntra_create_nfc_transfer` | `p_token TEXT, p_tag UUID` | `JSONB` | internal only |
| `zuntra_delete_card` | `p_token TEXT, p_card_id TEXT, p_org_id TEXT` | `VOID` | client-callable |
| `zuntra_delete_nfc_tag` | `p_token TEXT, p_tag UUID` | `VOID` | internal only |
| `zuntra_exchange_contact` | `card_id TEXT, contact_name TEXT, contact_email TEXT, contact_phone TEXT DEFAULT '', contact_company TEXT DEFAULT '', contact_note TEXT DEFAULT '', contact_answers JSONB DEFAULT '{}'` | `VOID` | client-callable |
| `zuntra_get_card_lead_form` | `card_id TEXT` | `JSONB` | client-callable |
| `zuntra_list_card_events` | `p_token TEXT, p_org_id TEXT` | `SETOF zuntra_card_events` | client-callable |
| `zuntra_list_cards` | `p_token TEXT, p_org_id TEXT` | `SETOF zuntra_cards` | client-callable |
| `zuntra_log_card_event` | `card_id TEXT, event_type TEXT, event_metadata JSONB DEFAULT '{}'` | `VOID` | client-callable |
| `zuntra_my_nfc_tags` | `p_token TEXT` | `JSONB` | internal only |
| `zuntra_nfc_default_card` | `p_user UUID` | `TEXT` | internal only |
| `zuntra_nfc_random` | `n INT` | `TEXT` | internal only |
| `zuntra_prepare_card_claims` | `p_token TEXT, p_event_id TEXT, p_limit INT DEFAULT 100) RETURNS TABLE (claim_id UUID, name TEXT, email TEXT, event_title TEXT) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$ DECLARE v_ev zuntra_events%ROWTYPE; BEGIN SELECT * INTO v_ev FROM zuntra_events WHERE id = p_event_id; IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF; PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'admin'); INSERT INTO zuntra_card_claims (registration_id, card_id, email) SELECT r.id, r.card_id, r.email FROM zuntra_registrations r WHERE r.event_id = p_event_id AND r.card_id IS NOT NULL ON CONFLICT (registration_id) DO NOTHING; RETURN QUERY SELECT c.id, r.name, c.email, v_ev.title FROM zuntra_card_claims c JOIN zuntra_registrations r ON r.id = c.registration_id WHERE r.event_id = p_event_id AND c.status = 'pending' AND c.sent_at IS NULL ORDER BY c.created_at LIMIT LEAST(GREATEST(p_limit, 1), 200); END; $$; CREATE OR REPLACE FUNCTION zuntra_card_claim_status(p_token TEXT, p_event_id TEXT` | `JSONB` | internal only |
| `zuntra_public_card` | `card_slug TEXT` | `JSONB` | client-callable |
| `zuntra_resolve_nfc_tag` | `p_code TEXT` | `JSONB` | internal only |
| `zuntra_update_card` | `p_token TEXT, p_card_id TEXT, p_org_id TEXT, p_data JSONB` | `VOID` | client-callable |
| `zuntra_update_nfc_tag` | `p_token TEXT, p_tag UUID, p_card TEXT DEFAULT NULL, p_label TEXT DEFAULT NULL, p_active BOOLEAN DEFAULT NULL` | `JSONB` | internal only |

### Leads & contacts

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_add_contact` | `p_token TEXT, p_org_id TEXT, p_card_id TEXT, p_data JSONB` | `BIGINT` | server only (service_role) |
| `zuntra_archive_lead` | `p_token TEXT, p_org_id TEXT, p_lead_id BIGINT` | `VOID` | client-callable |
| `zuntra_assign_leads_campaign` | `p_token TEXT, p_org_id TEXT, p_lead_ids BIGINT[], p_campaign_id UUID` | `INT` | internal only |
| `zuntra_clear_sample_contacts` | `p_token TEXT, p_org_id TEXT` | `INTEGER` | server only (service_role) |
| `zuntra_edit_contact` | `p_token TEXT, p_org_id TEXT, p_lead_id BIGINT, p_data JSONB` | `VOID` | internal only |
| `zuntra_list_lead_activities` | `p_token TEXT, p_org_id TEXT, p_lead_id BIGINT` | `SETOF zuntra_lead_activities` | client-callable |
| `zuntra_list_leads` | `p_token TEXT, p_org_id TEXT` | `SETOF zuntra_leads` | client-callable |
| `zuntra_load_sample_contacts` | `p_token TEXT, p_org_id TEXT` | `INTEGER` | server only (service_role) |
| `zuntra_merge_leads` | `p_token TEXT, p_org_id TEXT, p_keep_id BIGINT, p_remove_id BIGINT` | `VOID` | server only (service_role) |
| `zuntra_restore_lead` | `p_token TEXT, p_org_id TEXT, p_lead_id BIGINT` | `VOID` | client-callable |
| `zuntra_submit_contact_request` | `p_name TEXT, p_email TEXT, p_company TEXT DEFAULT '', p_subject TEXT DEFAULT '', p_message TEXT DEFAULT ''` | `JSONB` | client-callable |
| `zuntra_update_lead` | `p_token TEXT, p_org_id TEXT, p_lead_id BIGINT, p_changes JSONB` | `VOID` | client-callable |

### Campaigns

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_archive_campaign` | `p_token TEXT, p_org_id TEXT, p_campaign_id UUID, p_archive BOOLEAN DEFAULT true` | `VOID` | internal only |
| `zuntra_campaign_insights` | `p_token TEXT, p_org_id TEXT, p_campaign_id UUID` | `JSONB` | internal only |
| `zuntra_list_campaigns` | `p_token TEXT, p_org_id TEXT) RETURNS TABLE ( id UUID, name TEXT, description TEXT, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ, is_active BOOLEAN, form JSONB, hidden_fields JSONB, archived_at TIMESTAMPTZ, created_at TIMESTAMPTZ, lead_count BIGINT ) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$ BEGIN PERFORM zuntra_require_workspace(p_token, p_org_id, 'member'); RETURN QUERY SELECT k.id, k.name, k.description, k.starts_at, k.ends_at, k.is_active, k.form, k.hidden_fields, k.archived_at, k.created_at, (SELECT count(*) FROM zuntra_leads l WHERE l.campaign_id = k.id AND l.deleted_at IS NULL) FROM zuntra_campaigns k WHERE k.org_id = p_org_id ORDER BY k.archived_at NULLS FIRST, k.created_at DESC; END; $$; CREATE OR REPLACE FUNCTION zuntra_save_campaign(p_token TEXT, p_org_id TEXT, p_campaign JSONB` | `UUID` | internal only |

### Events

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_check_in` | `p_token TEXT, event_id TEXT, ticket TEXT` | `JSONB` | client-callable |
| `zuntra_create_event` | `p_token TEXT, p_org_id TEXT, p_data JSONB` | `TEXT` | client-callable |
| `zuntra_delete_event` | `p_token TEXT, p_event_id TEXT` | `VOID` | internal only |
| `zuntra_delete_registration` | `p_token TEXT, p_registration_id TEXT` | `VOID` | internal only |
| `zuntra_event_badges` | `p_token TEXT, p_event_id TEXT) RETURNS TABLE (registration_id TEXT, name TEXT, company TEXT, ticket_type TEXT, slug TEXT) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$ DECLARE v_org TEXT; BEGIN SELECT org_id INTO v_org FROM zuntra_events WHERE id = p_event_id; IF v_org IS NULL THEN RAISE EXCEPTION 'Event not found.'; END IF; PERFORM zuntra_require_workspace(p_token, v_org, 'member'); RETURN QUERY SELECT r.id, r.name, r.company, r.ticket_type, c.slug FROM zuntra_registrations r JOIN zuntra_cards c ON c.id = r.card_id WHERE r.event_id = p_event_id ORDER BY r.name; END; $$; REVOKE ALL ON FUNCTION zuntra_event_badges(TEXT, TEXT) FROM PUBLIC; GRANT EXECUTE ON FUNCTION zuntra_event_badges(TEXT, TEXT) TO anon, authenticated; -- Door check-in also accepts "card:<slug>", what a scan of the badge QR becomes. Only cards of this event's workspace match. CREATE OR REPLACE FUNCTION zuntra_check_in(p_token TEXT, event_id TEXT, ticket TEXT` | `JSONB` | client-callable |
| `zuntra_event_for_ticket` | `p_token TEXT, p_org_id TEXT, p_code TEXT` | `TEXT` | internal only |
| `zuntra_get_event` | `p_token TEXT, p_event_id TEXT` | `JSONB` | client-callable |
| `zuntra_import_registrations` | `p_token TEXT, p_event_id TEXT, p_rows JSONB` | `JSONB` | client-callable |
| `zuntra_list_events` | `p_token TEXT, p_org_id TEXT` | `SETOF zuntra_events` | client-callable |
| `zuntra_list_registrations` | `p_token TEXT, p_org_id TEXT, p_event_id TEXT DEFAULT NULL` | `SETOF zuntra_registrations` | client-callable |
| `zuntra_public_event` | `event_slug TEXT` | `JSONB` | client-callable |
| `zuntra_toggle_check_in` | `p_token TEXT, registration_id TEXT` | `VOID` | client-callable |

### Webhooks

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_claim_webhook_deliveries` | `p_limit INT DEFAULT 20) RETURNS TABLE (id BIGINT, event TEXT, payload JSONB, attempts INT, url TEXT, secret TEXT) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$ BEGIN DELETE FROM zuntra_webhook_deliveries WHERE status <> 'pending' AND created_at < now() - INTERVAL '14 days'; RETURN QUERY WITH due AS ( SELECT d.id FROM zuntra_webhook_deliveries d JOIN zuntra_webhooks w ON w.id = d.webhook_id WHERE d.status = 'pending' AND d.next_attempt_at <= now() AND w.is_active ORDER BY d.next_attempt_at LIMIT LEAST(GREATEST(p_limit, 1), 50) FOR UPDATE OF d SKIP LOCKED ), claimed AS ( UPDATE zuntra_webhook_deliveries d SET attempts = d.attempts + 1, next_attempt_at = now() + INTERVAL '5 minutes' WHERE d.id IN (SELECT due.id FROM due) RETURNING d.id, d.event, d.payload, d.attempts, d.webhook_id ) SELECT c.id, c.event, c.payload, c.attempts, w.url, w.secret FROM claimed c JOIN zuntra_webhooks w ON w.id = c.webhook_id; END; $$; -- Backoff: 1 minute, 5 minutes, 30 minutes, 2 hours, then give up after the 5th attempt. CREATE OR REPLACE FUNCTION zuntra_finish_webhook_delivery(p_id BIGINT, p_ok BOOLEAN, p_status INT, p_error TEXT` | `VOID` | server only (service_role) |
| `zuntra_delete_webhook` | `p_token TEXT, p_org_id TEXT, p_webhook_id UUID` | `VOID` | internal only |
| `zuntra_list_webhook_deliveries` | `p_token TEXT, p_org_id TEXT, p_webhook_id UUID) RETURNS TABLE (id BIGINT, event TEXT, status TEXT, attempts INT, response_status INT, last_error TEXT, created_at TIMESTAMPTZ, sent_at TIMESTAMPTZ) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$ BEGIN PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin'); RETURN QUERY SELECT d.id, d.event, d.status, d.attempts, d.response_status, d.last_error, d.created_at, d.sent_at FROM zuntra_webhook_deliveries d JOIN zuntra_webhooks w ON w.id = d.webhook_id WHERE w.id = p_webhook_id AND w.org_id = p_org_id ORDER BY d.created_at DESC LIMIT 20; END; $$; CREATE OR REPLACE FUNCTION zuntra_send_test_webhook(p_token TEXT, p_org_id TEXT, p_webhook_id UUID` | `VOID` | internal only |
| `zuntra_list_webhooks` | `p_token TEXT, p_org_id TEXT) RETURNS TABLE (id UUID, name TEXT, url TEXT, is_active BOOLEAN, secret_hint TEXT, last_status INT, last_attempt_at TIMESTAMPTZ, last_error TEXT, created_at TIMESTAMPTZ, pending BIGINT) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$ BEGIN PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin'); RETURN QUERY SELECT w.id, w.name, w.url, w.is_active, '...' || right(w.secret, 4), w.last_status, w.last_attempt_at, w.last_error, w.created_at, (SELECT count(*) FROM zuntra_webhook_deliveries d WHERE d.webhook_id = w.id AND d.status = 'pending') FROM zuntra_webhooks w WHERE w.org_id = p_org_id ORDER BY w.created_at DESC; END; $$; -- Creates or updates a webhook. The signing secret is returned once, on creation or when rotated, and never again. CREATE OR REPLACE FUNCTION zuntra_save_webhook(p_token TEXT, p_org_id TEXT, p_webhook JSONB` | `JSONB` | internal only |

### Signatures

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_get_signature` | `p_token TEXT, p_card_id TEXT` | `JSONB` | client-callable |
| `zuntra_get_team_signature` | `p_token TEXT, p_org_id TEXT` | `JSONB` | client-callable |
| `zuntra_save_signature` | `p_token TEXT, p_card_id TEXT, p_settings JSONB` | `JSONB` | client-callable |
| `zuntra_save_team_signature` | `p_token TEXT, p_org_id TEXT, p_template JSONB` | `JSONB` | client-callable |

### Billing

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_billing_context` | `p_token TEXT,p_workspace_id TEXT` | `JSONB` | client-callable |
| `zuntra_get_billing_summary` | `p_token TEXT,p_workspace_id TEXT` | `JSONB` | client-callable |

### Other

| Function | Args | Returns | Access |
|---|---|---|---|
| `zuntra_claim_complete` | `p_token TEXT, p_grant TEXT, p_session TEXT` | `JSONB` | internal only |
| `zuntra_claim_preview` | `p_token TEXT` | `JSONB` | internal only |
| `zuntra_confirm_recent_or_password` | `p_token TEXT, p_password TEXT` | `zuntra_user_accounts` | internal only |
| `zuntra_end_old_email_codes` | `-` | `TRIGGER` | internal only |
| `zuntra_mark_claim_sent` | `p_claim_id UUID` | `VOID` | server only (service_role) |
| `zuntra_new_code` | `-` | `TEXT` | internal only |
| `zuntra_normalize_phone` | `p_phone TEXT` | `TEXT` | internal only |
| `zuntra_session_account` | `p_token TEXT` | `zuntra_user_accounts` | internal only |
| `zuntra_set_claim_token` | `p_claim_id UUID, p_raw_token TEXT` | `VOID` | server only (service_role) |
| `zuntra_set_first_password` | `p_token TEXT, p_new_password TEXT` | `VOID` | internal only |
| `zuntra_signin_destination` | `p_channel TEXT, p_destination TEXT` | `TEXT` | internal only |
| `zuntra_slug_available` | `p_slug TEXT` | `BOOLEAN` | internal only |
| `zuntra_update_profile` | `p_token TEXT, p_full_name TEXT DEFAULT NULL, p_avatar_url TEXT DEFAULT NULL` | `VOID` | client-callable |

## Tables (shared data)
`zuntra_user_accounts`, `zuntra_user_sessions`, `zuntra_workspaces`, `zuntra_workspace_members`, `zuntra_departments`, `zuntra_cards`, `zuntra_card_events`, `zuntra_leads`, `zuntra_lead_activities`, `zuntra_contact_requests`, `zuntra_campaigns`, `zuntra_events`, `zuntra_registrations`, `zuntra_card_claims`, `zuntra_webhooks`, `zuntra_webhook_deliveries`, `zuntra_subscriptions`, `zuntra_billing_events`, `zuntra_signatures`, `zuntra_team_signatures`.

Direct table access is locked down; use the RPCs above rather than `.from(...)` queries.

## Parity checklist for the lead
- [ ] Sign in with the same account (email + phone + code) and see identical cards, leads, events
- [ ] Create/edit/delete card on mobile appears on web and vice versa
- [ ] Contact exchange, lead updates, merge, archive/restore
- [ ] Events: check-in, badges, registrations
- [ ] Billing via Stripe portal link
- [ ] Realtime subscriptions on cards/leads (add on both)
- [ ] Offline cache + sync on reconnect (mobile)
