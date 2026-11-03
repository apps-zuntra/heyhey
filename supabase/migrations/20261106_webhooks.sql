-- Outgoing webhooks: every new contact is queued for delivery to the URLs a workspace admin has added
-- (Zapier "Catch Hook", Make, n8n, a CRM's own endpoint ...). The queue lives in the database so nothing is lost while
-- a receiver is down; the `webhook-dispatch` edge function sends it, signs it, and retries with a growing delay.

CREATE TABLE IF NOT EXISTS zuntra_webhooks (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id          TEXT        NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    name            TEXT        NOT NULL,
    url             TEXT        NOT NULL,
    secret          TEXT        NOT NULL,
    is_active       BOOLEAN     NOT NULL DEFAULT true,
    last_status     INT,
    last_attempt_at TIMESTAMPTZ,
    last_error      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_zuntra_webhooks_org ON zuntra_webhooks(org_id);
ALTER TABLE zuntra_webhooks ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS zuntra_webhook_deliveries (
    id              BIGSERIAL   PRIMARY KEY,
    webhook_id      UUID        NOT NULL REFERENCES zuntra_webhooks(id) ON DELETE CASCADE,
    event           TEXT        NOT NULL,
    payload         JSONB       NOT NULL,
    status          TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    attempts        INT         NOT NULL DEFAULT 0,
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    response_status INT,
    last_error      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sent_at         TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_zuntra_webhook_deliveries_due ON zuntra_webhook_deliveries(next_attempt_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_zuntra_webhook_deliveries_hook ON zuntra_webhook_deliveries(webhook_id, created_at DESC);
ALTER TABLE zuntra_webhook_deliveries ENABLE ROW LEVEL SECURITY;

-- ──────────────────────────────────────────────────────────────────────────────
-- URL rules. Plain https only, on the standard port, to a public host name. Never an IP address, "localhost",
-- or an internal name, so a webhook cannot be pointed at the platform's own network.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_valid_webhook_url(p_url TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
    v_host TEXT;
BEGIN
    IF p_url IS NULL OR length(p_url) > 500 OR p_url !~ '^https://[^/:?#@\s]+(:443)?([/?#][^\s]*)?$' THEN RETURN false; END IF;
    v_host := lower(substring(p_url FROM '^https://([^/:?#@\s]+)'));
    IF v_host !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' THEN RETURN false; END IF;
    IF v_host ~ '^[0-9.]+$' THEN RETURN false; END IF;
    IF v_host ~ '(^|\.)(localhost|local|internal|localdomain|lan|home|corp|intranet)$' THEN RETURN false; END IF;
    RETURN true;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- Queue a delivery for every active webhook of the workspace whenever a contact is captured.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_queue_lead_webhooks()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    v_org TEXT;
    v_card_name TEXT;
    v_card_slug TEXT;
    v_campaign_name TEXT;
BEGIN
    SELECT c.org_id, c.name, c.slug INTO v_org, v_card_name, v_card_slug FROM zuntra_cards c WHERE c.id = NEW.card_id;
    IF v_org IS NULL OR NOT EXISTS (SELECT 1 FROM zuntra_webhooks w WHERE w.org_id = v_org AND w.is_active) THEN RETURN NEW; END IF;
    IF NEW.campaign_id IS NOT NULL THEN SELECT k.name INTO v_campaign_name FROM zuntra_campaigns k WHERE k.id = NEW.campaign_id; END IF;
    INSERT INTO zuntra_webhook_deliveries (webhook_id, event, payload)
    SELECT w.id, 'lead.created', jsonb_build_object(
        'event', 'lead.created',
        'created_at', NEW.created_at,
        'lead_id', NEW.id,
        'contact', jsonb_build_object('name', NEW.contact_name, 'email', NEW.contact_email, 'phone', NEW.contact_phone,
                                      'company', NEW.contact_company, 'note', NEW.contact_note),
        'answers', COALESCE(NEW.custom_answers, '{}'::jsonb),
        'hidden', COALESCE(NEW.hidden_data, '{}'::jsonb),
        'campaign', CASE WHEN NEW.campaign_id IS NULL THEN NULL ELSE jsonb_build_object('id', NEW.campaign_id, 'name', v_campaign_name) END,
        'card', jsonb_build_object('id', NEW.card_id, 'name', v_card_name, 'slug', v_card_slug))
      FROM zuntra_webhooks w WHERE w.org_id = v_org AND w.is_active;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS zuntra_leads_webhooks ON zuntra_leads;
CREATE TRIGGER zuntra_leads_webhooks AFTER INSERT ON zuntra_leads FOR EACH ROW EXECUTE FUNCTION zuntra_queue_lead_webhooks();

-- ──────────────────────────────────────────────────────────────────────────────
-- Admin: list, save, delete, deliveries, test
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_list_webhooks(p_token TEXT, p_org_id TEXT)
RETURNS TABLE (id UUID, name TEXT, url TEXT, is_active BOOLEAN, secret_hint TEXT, last_status INT, last_attempt_at TIMESTAMPTZ,
               last_error TEXT, created_at TIMESTAMPTZ, pending BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    RETURN QUERY
    SELECT w.id, w.name, w.url, w.is_active, '...' || right(w.secret, 4), w.last_status, w.last_attempt_at, w.last_error, w.created_at,
           (SELECT count(*) FROM zuntra_webhook_deliveries d WHERE d.webhook_id = w.id AND d.status = 'pending')
      FROM zuntra_webhooks w WHERE w.org_id = p_org_id ORDER BY w.created_at DESC;
END;
$$;

-- Creates or updates a webhook. The signing secret is returned once, on creation or when rotated, and never again.
CREATE OR REPLACE FUNCTION zuntra_save_webhook(p_token TEXT, p_org_id TEXT, p_webhook JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    v_id UUID;
    v_name TEXT := left(trim(COALESCE(p_webhook->>'name', '')), 60);
    v_url TEXT := trim(COALESCE(p_webhook->>'url', ''));
    v_secret TEXT;
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    IF v_name = '' THEN RAISE EXCEPTION 'Give the webhook a name.'; END IF;
    IF NOT zuntra_valid_webhook_url(v_url) THEN
        RAISE EXCEPTION 'Use a public https address, for example https://hooks.zapier.com/... Addresses that are plain http, an IP address or internal are not allowed.';
    END IF;
    IF NULLIF(p_webhook->>'id', '') IS NULL THEN
        IF (SELECT count(*) FROM zuntra_webhooks WHERE org_id = p_org_id) >= 5 THEN RAISE EXCEPTION 'A workspace can have up to 5 webhooks.'; END IF;
        v_secret := 'whsec_' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
        INSERT INTO zuntra_webhooks (org_id, name, url, secret, is_active)
        VALUES (p_org_id, v_name, v_url, v_secret, COALESCE((p_webhook->>'is_active')::boolean, true))
        RETURNING id INTO v_id;
        RETURN jsonb_build_object('id', v_id, 'secret', v_secret);
    END IF;
    v_id := (p_webhook->>'id')::uuid;
    IF COALESCE((p_webhook->>'rotate_secret')::boolean, false) THEN
        v_secret := 'whsec_' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    END IF;
    UPDATE zuntra_webhooks SET name = v_name, url = v_url, is_active = COALESCE((p_webhook->>'is_active')::boolean, is_active),
           secret = COALESCE(v_secret, secret)
     WHERE id = v_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Webhook not found or access denied.' USING ERRCODE = '42501'; END IF;
    RETURN jsonb_build_object('id', v_id, 'secret', v_secret);
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_delete_webhook(p_token TEXT, p_org_id TEXT, p_webhook_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    DELETE FROM zuntra_webhooks WHERE id = p_webhook_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Webhook not found or access denied.' USING ERRCODE = '42501'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_webhook_deliveries(p_token TEXT, p_org_id TEXT, p_webhook_id UUID)
RETURNS TABLE (id BIGINT, event TEXT, status TEXT, attempts INT, response_status INT, last_error TEXT, created_at TIMESTAMPTZ, sent_at TIMESTAMPTZ)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    RETURN QUERY
    SELECT d.id, d.event, d.status, d.attempts, d.response_status, d.last_error, d.created_at, d.sent_at
      FROM zuntra_webhook_deliveries d JOIN zuntra_webhooks w ON w.id = d.webhook_id
     WHERE w.id = p_webhook_id AND w.org_id = p_org_id
     ORDER BY d.created_at DESC LIMIT 20;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_send_test_webhook(p_token TEXT, p_org_id TEXT, p_webhook_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    IF NOT EXISTS (SELECT 1 FROM zuntra_webhooks WHERE id = p_webhook_id AND org_id = p_org_id) THEN
        RAISE EXCEPTION 'Webhook not found or access denied.' USING ERRCODE = '42501';
    END IF;
    INSERT INTO zuntra_webhook_deliveries (webhook_id, event, payload)
    VALUES (p_webhook_id, 'test', jsonb_build_object(
        'event', 'test', 'created_at', now(), 'lead_id', 0,
        'contact', jsonb_build_object('name', 'Sample Contact', 'email', 'sample@example.com', 'phone', '+1 555 0100', 'company', 'Example Co', 'note', 'This is a test from HeyHeyy.'),
        'answers', '{}'::jsonb, 'hidden', '{}'::jsonb, 'campaign', NULL,
        'card', jsonb_build_object('id', 'test', 'name', 'Test card', 'slug', 'test')));
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- Dispatcher (service role only): claim what is due, then report what happened.
-- A claim leases the delivery for 5 minutes so two dispatchers never send the same one.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_claim_webhook_deliveries(p_limit INT DEFAULT 20)
RETURNS TABLE (id BIGINT, event TEXT, payload JSONB, attempts INT, url TEXT, secret TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    DELETE FROM zuntra_webhook_deliveries WHERE status <> 'pending' AND created_at < now() - INTERVAL '14 days';
    RETURN QUERY
    WITH due AS (
        SELECT d.id FROM zuntra_webhook_deliveries d JOIN zuntra_webhooks w ON w.id = d.webhook_id
         WHERE d.status = 'pending' AND d.next_attempt_at <= now() AND w.is_active
         ORDER BY d.next_attempt_at LIMIT LEAST(GREATEST(p_limit, 1), 50)
         FOR UPDATE OF d SKIP LOCKED
    ), claimed AS (
        UPDATE zuntra_webhook_deliveries d SET attempts = d.attempts + 1, next_attempt_at = now() + INTERVAL '5 minutes'
         WHERE d.id IN (SELECT due.id FROM due)
        RETURNING d.id, d.event, d.payload, d.attempts, d.webhook_id
    )
    SELECT c.id, c.event, c.payload, c.attempts, w.url, w.secret FROM claimed c JOIN zuntra_webhooks w ON w.id = c.webhook_id;
END;
$$;

-- Backoff: 1 minute, 5 minutes, 30 minutes, 2 hours, then give up after the 5th attempt.
CREATE OR REPLACE FUNCTION zuntra_finish_webhook_delivery(p_id BIGINT, p_ok BOOLEAN, p_status INT, p_error TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    d zuntra_webhook_deliveries;
BEGIN
    SELECT * INTO d FROM zuntra_webhook_deliveries WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RETURN; END IF;
    IF p_ok THEN
        UPDATE zuntra_webhook_deliveries SET status = 'sent', response_status = p_status, last_error = NULL, sent_at = now() WHERE id = p_id;
    ELSIF d.attempts >= 5 THEN
        UPDATE zuntra_webhook_deliveries SET status = 'failed', response_status = p_status, last_error = left(COALESCE(p_error, ''), 300) WHERE id = p_id;
    ELSE
        UPDATE zuntra_webhook_deliveries SET response_status = p_status, last_error = left(COALESCE(p_error, ''), 300),
               next_attempt_at = now() + CASE d.attempts WHEN 1 THEN INTERVAL '1 minute' WHEN 2 THEN INTERVAL '5 minutes' WHEN 3 THEN INTERVAL '30 minutes' ELSE INTERVAL '2 hours' END
         WHERE id = p_id;
    END IF;
    UPDATE zuntra_webhooks SET last_status = p_status, last_attempt_at = now(), last_error = CASE WHEN p_ok THEN NULL ELSE left(COALESCE(p_error, ''), 300) END
     WHERE id = d.webhook_id;
END;
$$;

DO $$
DECLARE f TEXT;
BEGIN
    FOREACH f IN ARRAY ARRAY[
        'zuntra_list_webhooks(TEXT,TEXT)',
        'zuntra_save_webhook(TEXT,TEXT,JSONB)',
        'zuntra_delete_webhook(TEXT,TEXT,UUID)',
        'zuntra_list_webhook_deliveries(TEXT,TEXT,UUID)',
        'zuntra_send_test_webhook(TEXT,TEXT,UUID)'
    ] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', f);
    END LOOP;
    -- Only the edge function (service role) may claim and finish deliveries; secrets never reach a browser.
    FOREACH f IN ARRAY ARRAY['zuntra_claim_webhook_deliveries(INT)', 'zuntra_finish_webhook_delivery(BIGINT,BOOLEAN,INT,TEXT)', 'zuntra_valid_webhook_url(TEXT)', 'zuntra_queue_lead_webhooks()'] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon, authenticated', f);
    END LOOP;
    GRANT EXECUTE ON FUNCTION zuntra_claim_webhook_deliveries(INT) TO service_role;
    GRANT EXECUTE ON FUNCTION zuntra_finish_webhook_delivery(BIGINT, BOOLEAN, INT, TEXT) TO service_role;
END $$;
