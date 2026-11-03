-- Event lead capture: campaigns, custom lead form, hidden fields, insights.
-- A campaign is one event (or one push). While it is active, every card in the workspace tags new leads with it,
-- shows its custom form, and stamps the campaign's hidden fields onto the lead. All access goes through RPCs.

CREATE TABLE IF NOT EXISTS zuntra_campaigns (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id        TEXT        NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    name          TEXT        NOT NULL,
    description   TEXT        NOT NULL DEFAULT '',
    starts_at     TIMESTAMPTZ,
    ends_at       TIMESTAMPTZ,
    is_active     BOOLEAN     NOT NULL DEFAULT true,
    -- {"fields":[{"id":"q1","label":"Budget","type":"text|longtext|choice","required":false,"options":[]}],"gate":false}
    form          JSONB       NOT NULL DEFAULT '{"fields":[],"gate":false}',
    -- {"Source":"Expo 2026","Region":"EMEA"}: stamped on every lead, only ever shown to admins.
    hidden_fields JSONB       NOT NULL DEFAULT '{}',
    archived_at   TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_zuntra_campaigns_org ON zuntra_campaigns(org_id, created_at DESC);
ALTER TABLE zuntra_campaigns ENABLE ROW LEVEL SECURITY;

ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES zuntra_campaigns(id) ON DELETE SET NULL;
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS custom_answers JSONB NOT NULL DEFAULT '{}';
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS hidden_data JSONB NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS idx_zuntra_leads_campaign ON zuntra_leads(campaign_id, created_at DESC) WHERE campaign_id IS NOT NULL;

-- ──────────────────────────────────────────────────────────────────────────────
-- Helpers
-- ──────────────────────────────────────────────────────────────────────────────

-- The one campaign a card is currently running: active, not archived, inside its dates. Newest start wins.
CREATE OR REPLACE FUNCTION zuntra_card_active_campaign(p_card_id TEXT)
RETURNS zuntra_campaigns
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
    SELECT k.* FROM zuntra_campaigns k
      JOIN zuntra_cards c ON c.org_id = k.org_id
     WHERE c.id = p_card_id
       AND k.is_active AND k.archived_at IS NULL
       AND (k.starts_at IS NULL OR k.starts_at <= now())
       AND (k.ends_at IS NULL OR k.ends_at >= now())
     ORDER BY k.starts_at DESC NULLS LAST, k.created_at DESC
     LIMIT 1;
$$;
REVOKE ALL ON FUNCTION zuntra_card_active_campaign(TEXT) FROM PUBLIC;

-- Validates and normalises a form definition. Raises a readable error for anything unusual.
CREATE OR REPLACE FUNCTION zuntra_clean_campaign_form(p_form JSONB)
RETURNS JSONB
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
    v_fields JSONB := '[]'::jsonb;
    v_item JSONB;
    v_idx INT := 0;
    v_label TEXT;
    v_type TEXT;
    v_options JSONB;
    v_labels TEXT[] := ARRAY[]::TEXT[];
BEGIN
    IF p_form IS NULL OR jsonb_typeof(p_form) <> 'object' THEN
        RETURN '{"fields":[],"gate":false}'::jsonb;
    END IF;
    IF jsonb_typeof(COALESCE(p_form->'fields', '[]'::jsonb)) <> 'array' THEN
        RAISE EXCEPTION 'Form fields must be a list.';
    END IF;
    IF jsonb_array_length(COALESCE(p_form->'fields', '[]'::jsonb)) > 3 THEN
        RAISE EXCEPTION 'A lead form can have up to 3 custom fields.';
    END IF;
    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_form->'fields', '[]'::jsonb)) LOOP
        v_idx := v_idx + 1;
        v_label := left(trim(COALESCE(v_item->>'label', '')), 60);
        IF v_label = '' THEN RAISE EXCEPTION 'Every custom field needs a label.'; END IF;
        IF lower(v_label) = ANY(v_labels) THEN RAISE EXCEPTION 'Custom field labels must be different from each other.'; END IF;
        v_labels := v_labels || lower(v_label);
        v_type := COALESCE(v_item->>'type', 'text');
        IF v_type NOT IN ('text', 'longtext', 'choice') THEN RAISE EXCEPTION 'Choose a valid field type.'; END IF;
        v_options := '[]'::jsonb;
        IF v_type = 'choice' THEN
            SELECT COALESCE(jsonb_agg(to_jsonb(left(trim(o), 60))), '[]'::jsonb) INTO v_options
              FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(v_item->'options') = 'array' THEN v_item->'options' ELSE '[]'::jsonb END) o
             WHERE trim(o) <> '';
            IF jsonb_array_length(v_options) < 2 OR jsonb_array_length(v_options) > 8 THEN
                RAISE EXCEPTION 'A choice field needs between 2 and 8 options.';
            END IF;
        END IF;
        v_fields := v_fields || jsonb_build_array(jsonb_build_object(
            'id', 'q' || v_idx, 'label', v_label, 'type', v_type,
            'required', COALESCE((v_item->>'required')::boolean, false), 'options', v_options));
    END LOOP;
    RETURN jsonb_build_object('fields', v_fields, 'gate', COALESCE((p_form->>'gate')::boolean, false));
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_clean_hidden_fields(p_hidden JSONB)
RETURNS JSONB
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
    v_out JSONB := '{}'::jsonb;
    r RECORD;
    v_key TEXT;
BEGIN
    IF p_hidden IS NULL OR jsonb_typeof(p_hidden) <> 'object' THEN RETURN '{}'::jsonb; END IF;
    FOR r IN SELECT key, value FROM jsonb_each_text(p_hidden) LOOP
        v_key := left(trim(r.key), 40);
        IF v_key = '' OR trim(COALESCE(r.value, '')) = '' THEN CONTINUE; END IF;
        v_out := v_out || jsonb_build_object(v_key, left(trim(r.value), 120));
    END LOOP;
    IF (SELECT count(*) FROM jsonb_object_keys(v_out)) > 5 THEN RAISE EXCEPTION 'Use up to 5 hidden fields.'; END IF;
    RETURN v_out;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- Public: the form a card should show right now (never includes hidden fields)
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_get_card_lead_form(card_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    k zuntra_campaigns;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM zuntra_cards WHERE id = card_id AND is_active = true) THEN RETURN NULL; END IF;
    k := zuntra_card_active_campaign(card_id);
    IF k.id IS NULL THEN RETURN NULL; END IF;
    RETURN jsonb_build_object('campaign_id', k.id, 'campaign_name', k.name,
        'fields', COALESCE(k.form->'fields', '[]'::jsonb), 'gate', COALESCE((k.form->>'gate')::boolean, false));
END;
$$;
REVOKE ALL ON FUNCTION zuntra_get_card_lead_form(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_get_card_lead_form(TEXT) TO anon, authenticated;

-- ──────────────────────────────────────────────────────────────────────────────
-- Public: submit a lead. Same checks as before, plus campaign tagging, custom answers and hidden fields.
-- ──────────────────────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS zuntra_exchange_contact(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION zuntra_exchange_contact(
    card_id         TEXT,
    contact_name    TEXT,
    contact_email   TEXT,
    contact_phone   TEXT   DEFAULT '',
    contact_company TEXT   DEFAULT '',
    contact_note    TEXT   DEFAULT '',
    contact_answers JSONB  DEFAULT '{}'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_name TEXT;
    v_email TEXT;
    v_phone TEXT;
    v_company TEXT;
    v_note TEXT;
    v_headers TEXT;
    v_source_ip TEXT := NULL;
    v_recent_source INT;
    v_recent_card INT;
    k zuntra_campaigns;
    v_field JSONB;
    v_value TEXT;
    v_answers JSONB := '{}'::jsonb;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM zuntra_cards WHERE id = card_id AND is_active = true) THEN
        RAISE EXCEPTION 'This card is not currently accepting contact exchanges.' USING ERRCODE = 'P0001';
    END IF;

    v_name := trim(coalesce(contact_name, ''));
    v_email := lower(trim(coalesce(contact_email, '')));
    v_phone := trim(coalesce(contact_phone, ''));
    v_company := trim(coalesce(contact_company, ''));
    v_note := trim(coalesce(contact_note, ''));

    IF length(v_name) < 1 OR length(v_name) > 120 THEN
        RAISE EXCEPTION 'Name must be between 1 and 120 characters.' USING ERRCODE = 'P0001';
    END IF;
    IF length(v_email) < 3 OR length(v_email) > 254 OR v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN
        RAISE EXCEPTION 'Enter a valid email address.' USING ERRCODE = 'P0001';
    END IF;
    IF length(v_phone) > 50 THEN
        RAISE EXCEPTION 'Phone number must not exceed 50 characters.' USING ERRCODE = 'P0001';
    END IF;
    IF length(v_company) > 120 THEN
        RAISE EXCEPTION 'Company name must not exceed 120 characters.' USING ERRCODE = 'P0001';
    END IF;
    IF length(v_note) > 2000 THEN
        RAISE EXCEPTION 'Note must not exceed 2000 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Custom answers are checked against the campaign that is running right now.
    k := zuntra_card_active_campaign(card_id);
    IF k.id IS NOT NULL THEN
        FOR v_field IN SELECT * FROM jsonb_array_elements(COALESCE(k.form->'fields', '[]'::jsonb)) LOOP
            v_value := left(trim(COALESCE(contact_answers->>(v_field->>'id'), '')), 500);
            IF v_value = '' THEN
                IF COALESCE((v_field->>'required')::boolean, false) THEN
                    RAISE EXCEPTION 'Please answer: %', v_field->>'label' USING ERRCODE = 'P0001';
                END IF;
                CONTINUE;
            END IF;
            IF v_field->>'type' = 'choice' AND NOT (v_field->'options') ? v_value THEN
                RAISE EXCEPTION 'Choose one of the listed options for: %', v_field->>'label' USING ERRCODE = 'P0001';
            END IF;
            v_answers := v_answers || jsonb_build_object(v_field->>'label', v_value);
        END LOOP;
    END IF;

    IF EXISTS (
        SELECT 1 FROM zuntra_leads
        WHERE zuntra_leads.card_id = zuntra_exchange_contact.card_id
          AND zuntra_leads.contact_email = v_email
          AND zuntra_leads.created_at > now() - INTERVAL '24 hours'
    ) THEN
        RETURN;
    END IF;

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

    IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
        SELECT count(*) INTO v_recent_source
        FROM zuntra_leads
        WHERE source_ip = v_source_ip
          AND created_at > now() - INTERVAL '1 hour';
        IF v_recent_source >= 15 THEN
            RAISE EXCEPTION 'Too many contact exchanges from this source. Please try again later.' USING ERRCODE = 'P0001';
        END IF;
    ELSE
        SELECT count(*) INTO v_recent_card
        FROM zuntra_leads
        WHERE zuntra_leads.card_id = zuntra_exchange_contact.card_id
          AND created_at > now() - INTERVAL '1 hour';
        IF v_recent_card >= 30 THEN
            RAISE EXCEPTION 'Too many contact exchanges for this card. Please try again later.' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    INSERT INTO zuntra_leads (card_id, contact_name, contact_email, contact_phone, contact_company, contact_note, source_ip,
                              campaign_id, custom_answers, hidden_data)
    VALUES (card_id, v_name, v_email, v_phone, v_company, v_note, v_source_ip,
            k.id, v_answers, COALESCE(k.hidden_fields, '{}'::jsonb));
END;
$$;
REVOKE ALL ON FUNCTION zuntra_exchange_contact(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_exchange_contact(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

-- ──────────────────────────────────────────────────────────────────────────────
-- Admin: list, save, archive, assign, insights
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_list_campaigns(p_token TEXT, p_org_id TEXT)
RETURNS TABLE (
    id UUID, name TEXT, description TEXT, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ, is_active BOOLEAN,
    form JSONB, hidden_fields JSONB, archived_at TIMESTAMPTZ, created_at TIMESTAMPTZ, lead_count BIGINT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    RETURN QUERY
    SELECT k.id, k.name, k.description, k.starts_at, k.ends_at, k.is_active, k.form, k.hidden_fields, k.archived_at, k.created_at,
           (SELECT count(*) FROM zuntra_leads l WHERE l.campaign_id = k.id AND l.deleted_at IS NULL)
      FROM zuntra_campaigns k
     WHERE k.org_id = p_org_id
     ORDER BY k.archived_at NULLS FIRST, k.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_save_campaign(p_token TEXT, p_org_id TEXT, p_campaign JSONB)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    v_id UUID;
    v_name TEXT := left(trim(COALESCE(p_campaign->>'name', '')), 80);
    v_start TIMESTAMPTZ := NULLIF(p_campaign->>'starts_at', '')::timestamptz;
    v_end TIMESTAMPTZ := NULLIF(p_campaign->>'ends_at', '')::timestamptz;
    v_form JSONB;
    v_hidden JSONB;
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    IF v_name = '' THEN RAISE EXCEPTION 'Give the campaign a name.'; END IF;
    IF v_start IS NOT NULL AND v_end IS NOT NULL AND v_end <= v_start THEN RAISE EXCEPTION 'The end must be after the start.'; END IF;
    v_form := zuntra_clean_campaign_form(p_campaign->'form');
    v_hidden := zuntra_clean_hidden_fields(p_campaign->'hidden_fields');

    IF NULLIF(p_campaign->>'id', '') IS NULL THEN
        INSERT INTO zuntra_campaigns (org_id, name, description, starts_at, ends_at, is_active, form, hidden_fields)
        VALUES (p_org_id, v_name, left(COALESCE(p_campaign->>'description', ''), 500), v_start, v_end,
                COALESCE((p_campaign->>'is_active')::boolean, true), v_form, v_hidden)
        RETURNING id INTO v_id;
    ELSE
        v_id := (p_campaign->>'id')::uuid;
        UPDATE zuntra_campaigns SET name = v_name, description = left(COALESCE(p_campaign->>'description', ''), 500),
               starts_at = v_start, ends_at = v_end, is_active = COALESCE((p_campaign->>'is_active')::boolean, is_active),
               form = v_form, hidden_fields = v_hidden, updated_at = now()
         WHERE id = v_id AND org_id = p_org_id;
        IF NOT FOUND THEN RAISE EXCEPTION 'Campaign not found or access denied.' USING ERRCODE = '42501'; END IF;
        -- Hidden fields re-sync onto contacts that were already captured.
        UPDATE zuntra_leads SET hidden_data = v_hidden WHERE campaign_id = v_id;
    END IF;
    RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_archive_campaign(p_token TEXT, p_org_id TEXT, p_campaign_id UUID, p_archive BOOLEAN DEFAULT true)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    UPDATE zuntra_campaigns SET archived_at = CASE WHEN p_archive THEN now() ELSE NULL END, updated_at = now()
     WHERE id = p_campaign_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Campaign not found or access denied.' USING ERRCODE = '42501'; END IF;
END;
$$;

-- Adds (or removes, with NULL) leads to a campaign after the fact. Hidden fields follow the campaign.
CREATE OR REPLACE FUNCTION zuntra_assign_leads_campaign(p_token TEXT, p_org_id TEXT, p_lead_ids BIGINT[], p_campaign_id UUID)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    v_hidden JSONB := '{}'::jsonb;
    v_count INT;
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    IF cardinality(p_lead_ids) > 500 THEN RAISE EXCEPTION 'Choose up to 500 contacts at a time.'; END IF;
    IF p_campaign_id IS NOT NULL THEN
        SELECT hidden_fields INTO v_hidden FROM zuntra_campaigns WHERE id = p_campaign_id AND org_id = p_org_id;
        IF NOT FOUND THEN RAISE EXCEPTION 'Campaign not found or access denied.' USING ERRCODE = '42501'; END IF;
    END IF;
    UPDATE zuntra_leads l SET campaign_id = p_campaign_id,
           hidden_data = CASE WHEN p_campaign_id IS NULL THEN '{}'::jsonb ELSE v_hidden END, updated_at = now()
      FROM zuntra_cards c
     WHERE l.id = ANY(p_lead_ids) AND c.id = l.card_id AND c.org_id = p_org_id AND l.deleted_at IS NULL;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_campaign_insights(p_token TEXT, p_org_id TEXT, p_campaign_id UUID)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    k zuntra_campaigns;
    v_from TIMESTAMPTZ;
    v_to TIMESTAMPTZ;
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    SELECT * INTO k FROM zuntra_campaigns WHERE id = p_campaign_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Campaign not found or access denied.' USING ERRCODE = '42501'; END IF;
    v_from := COALESCE(k.starts_at, k.created_at);
    v_to := COALESCE(k.ends_at, now());
    RETURN jsonb_build_object(
        'leads', (SELECT count(*) FROM zuntra_leads l WHERE l.campaign_id = k.id AND l.deleted_at IS NULL),
        'by_status', COALESCE((SELECT jsonb_object_agg(s, n) FROM (SELECT COALESCE(l.status, 'new') s, count(*) n FROM zuntra_leads l WHERE l.campaign_id = k.id AND l.deleted_at IS NULL GROUP BY 1) x), '{}'::jsonb),
        'by_card', COALESCE((SELECT jsonb_agg(jsonb_build_object('card_id', card_id, 'name', name, 'count', n) ORDER BY n DESC)
                               FROM (SELECT l.card_id, c.name, count(*) n FROM zuntra_leads l JOIN zuntra_cards c ON c.id = l.card_id WHERE l.campaign_id = k.id AND l.deleted_at IS NULL GROUP BY l.card_id, c.name ORDER BY n DESC LIMIT 20) x), '[]'::jsonb),
        'by_day', COALESCE((SELECT jsonb_agg(jsonb_build_object('day', d, 'count', n) ORDER BY d)
                               FROM (SELECT (l.created_at AT TIME ZONE 'UTC')::date d, count(*) n FROM zuntra_leads l WHERE l.campaign_id = k.id AND l.deleted_at IS NULL GROUP BY 1) x), '[]'::jsonb),
        'top_tags', COALESCE((SELECT jsonb_agg(jsonb_build_object('tag', t, 'count', n) ORDER BY n DESC)
                               FROM (SELECT t, count(*) n FROM zuntra_leads l, jsonb_array_elements_text(l.tags) t WHERE l.campaign_id = k.id AND l.deleted_at IS NULL GROUP BY t ORDER BY n DESC LIMIT 8) x), '[]'::jsonb),
        'card_views', (SELECT count(*) FROM zuntra_card_events e JOIN zuntra_cards c ON c.id = e.card_id WHERE c.org_id = p_org_id AND e.event_type = 'view' AND e.created_at BETWEEN v_from AND v_to),
        'qr_scans', (SELECT count(*) FROM zuntra_card_events e JOIN zuntra_cards c ON c.id = e.card_id WHERE c.org_id = p_org_id AND e.event_type = 'qr_scan' AND e.created_at BETWEEN v_from AND v_to)
    );
END;
$$;

DO $$
DECLARE f TEXT;
BEGIN
    FOREACH f IN ARRAY ARRAY[
        'zuntra_list_campaigns(TEXT,TEXT)',
        'zuntra_save_campaign(TEXT,TEXT,JSONB)',
        'zuntra_archive_campaign(TEXT,TEXT,UUID,BOOLEAN)',
        'zuntra_assign_leads_campaign(TEXT,TEXT,BIGINT[],UUID)',
        'zuntra_campaign_insights(TEXT,TEXT,UUID)'
    ] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', f);
    END LOOP;
END $$;

-- ==========================================================================
-- 20261111: persistent email signatures
-- Keep this section in sync with supabase/migrations/20261111_signatures.sql.
-- ==========================================================================

CREATE TABLE IF NOT EXISTS public.zuntra_signatures (
    card_id    TEXT PRIMARY KEY REFERENCES public.zuntra_cards(id) ON DELETE CASCADE,
    org_id     TEXT NOT NULL REFERENCES public.zuntra_workspaces(id) ON DELETE CASCADE,
    settings   JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_zuntra_signatures_org ON public.zuntra_signatures(org_id);
ALTER TABLE public.zuntra_signatures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.zuntra_signatures FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.zuntra_team_signatures (
    org_id     TEXT PRIMARY KEY REFERENCES public.zuntra_workspaces(id) ON DELETE CASCADE,
    settings   JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.zuntra_team_signatures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.zuntra_team_signatures FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.zuntra_validate_signature_settings(p_settings JSONB)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, extensions
AS $$
DECLARE
    v_key TEXT;
    v_value JSONB;
    v_text TEXT;
BEGIN
    IF p_settings IS NULL OR jsonb_typeof(p_settings) <> 'object' THEN
        RAISE EXCEPTION 'Signature settings must be an object.';
    END IF;
    IF octet_length(convert_to(p_settings::text, 'UTF8')) >= 8192 THEN
        RAISE EXCEPTION 'Signature settings must be smaller than 8 KB.';
    END IF;
    SELECT key INTO v_key FROM jsonb_object_keys(p_settings) AS key
     WHERE key <> ALL (ARRAY[
       'sigStyle','signatureSize','font','pickedAccent','visibleFields',
       'saveLabel','includePromoBanner','promoText','promoUrl','promoBgColor',
       'campaignImageUrl','campaignLinkUrl','campaignAltText','campaignStartDate','campaignEndDate'
     ]::TEXT[]) LIMIT 1;
    IF v_key IS NOT NULL THEN RAISE EXCEPTION 'Unknown signature setting: %', v_key; END IF;
    IF p_settings ? 'sigStyle' AND p_settings->>'sigStyle' NOT IN ('executive_banner','modern_compact','promo_strip') THEN RAISE EXCEPTION 'Choose a valid signature layout.'; END IF;
    IF p_settings ? 'signatureSize' AND p_settings->>'signatureSize' NOT IN ('small','medium','large') THEN RAISE EXCEPTION 'Choose a valid signature size.'; END IF;
    IF p_settings ? 'font' AND p_settings->>'font' NOT IN ('Arial','Georgia','Trebuchet MS') THEN RAISE EXCEPTION 'Choose a valid signature font.'; END IF;
    FOREACH v_key IN ARRAY ARRAY['pickedAccent','promoBgColor'] LOOP
        IF p_settings ? v_key THEN
            v_text := p_settings->>v_key;
            IF v_text <> '' AND v_text !~ '^#[0-9A-Fa-f]{6}$' THEN RAISE EXCEPTION '% must be a six-digit hex colour.', v_key; END IF;
        END IF;
    END LOOP;
    FOREACH v_key IN ARRAY ARRAY['promoUrl','campaignImageUrl','campaignLinkUrl'] LOOP
      IF p_settings ? v_key THEN
        v_text := trim(p_settings->>v_key);
        IF v_text <> '' AND v_text !~ '^https://[^[:space:]]+$' THEN RAISE EXCEPTION 'Signature links must use https.'; END IF;
      END IF;
    END LOOP;
    IF p_settings ? 'visibleFields' THEN
        IF jsonb_typeof(p_settings->'visibleFields') <> 'object' THEN RAISE EXCEPTION 'Visible fields must be an object.'; END IF;
        FOR v_key, v_value IN SELECT key, value FROM jsonb_each(p_settings->'visibleFields') LOOP
            IF v_key <> ALL (ARRAY['phone','email','website','location','linkedin','instagram','whatsapp','calendar']::TEXT[]) THEN RAISE EXCEPTION 'Unknown signature field: %', v_key; END IF;
            IF jsonb_typeof(v_value) <> 'boolean' THEN RAISE EXCEPTION 'Signature field choices must be true or false.'; END IF;
        END LOOP;
    END IF;
    IF p_settings ? 'includePromoBanner' AND jsonb_typeof(p_settings->'includePromoBanner') <> 'boolean' THEN RAISE EXCEPTION 'Banner visibility must be true or false.'; END IF;
    IF length(COALESCE(p_settings->>'saveLabel','')) > 40 THEN RAISE EXCEPTION 'Button label is too long.'; END IF;
    IF length(COALESCE(p_settings->>'promoText','')) > 120 THEN RAISE EXCEPTION 'Banner text is too long.'; END IF;
    IF length(COALESCE(p_settings->>'campaignAltText','')) > 160 THEN RAISE EXCEPTION 'Campaign image description is too long.'; END IF;
    IF length(COALESCE(p_settings->>'campaignImageUrl','')) > 500 OR length(COALESCE(p_settings->>'campaignLinkUrl','')) > 500 THEN RAISE EXCEPTION 'Campaign URL is too long.'; END IF;
    FOREACH v_key IN ARRAY ARRAY['campaignStartDate','campaignEndDate'] LOOP
      IF p_settings ? v_key THEN
        v_text := p_settings->>v_key;
        IF v_text <> '' THEN
          IF v_text !~ '^\d{4}-\d{2}-\d{2}$' THEN RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.'; END IF;
          BEGIN
            IF to_char(v_text::DATE, 'YYYY-MM-DD') <> v_text THEN RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.'; END IF;
          EXCEPTION
            WHEN datetime_field_overflow OR invalid_datetime_format THEN RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.';
          END;
        END IF;
      END IF;
    END LOOP;
    IF NULLIF(p_settings->>'campaignStartDate','') IS NOT NULL AND NULLIF(p_settings->>'campaignEndDate','') IS NOT NULL
       AND (p_settings->>'campaignEndDate') < (p_settings->>'campaignStartDate') THEN RAISE EXCEPTION 'Campaign end date must be on or after the start date.'; END IF;
    RETURN p_settings;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_validate_team_signature(p_template JSONB)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, extensions
AS $$
DECLARE
    v_key TEXT;
    v_item JSONB;
    v_group TEXT;
    v_allowed JSONB := '[]'::jsonb;
BEGIN
    IF p_template IS NULL OR jsonb_typeof(p_template) <> 'object' THEN RAISE EXCEPTION 'Team signature template must be an object.'; END IF;
    IF octet_length(convert_to(p_template::text, 'UTF8')) >= 8192 THEN RAISE EXCEPTION 'Team signature template must be smaller than 8 KB.'; END IF;
    SELECT key INTO v_key FROM jsonb_object_keys(p_template) AS key
     WHERE key <> ALL (ARRAY['enabled','settings','allowedOverrides']::TEXT[]) LIMIT 1;
    IF v_key IS NOT NULL THEN RAISE EXCEPTION 'Unknown team signature setting: %', v_key; END IF;
    IF p_template ? 'enabled' AND jsonb_typeof(p_template->'enabled') <> 'boolean' THEN RAISE EXCEPTION 'Team signature status must be true or false.'; END IF;
    IF p_template ? 'allowedOverrides' AND jsonb_typeof(p_template->'allowedOverrides') <> 'array' THEN RAISE EXCEPTION 'Allowed signature overrides must be a list.'; END IF;
    FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_template->'allowedOverrides', '[]'::jsonb)) LOOP
        IF jsonb_typeof(v_item) <> 'string' THEN RAISE EXCEPTION 'Choose valid signature override groups.'; END IF;
        v_group := v_item #>> '{}';
        IF v_group NOT IN ('layout','brand','fields','button','campaign') THEN RAISE EXCEPTION 'Unknown signature override group: %', v_group; END IF;
        IF NOT v_allowed ? v_group THEN v_allowed := v_allowed || jsonb_build_array(v_group); END IF;
    END LOOP;
    RETURN jsonb_build_object(
      'enabled', COALESCE((p_template->>'enabled')::boolean, false),
      'settings', public.zuntra_validate_signature_settings(COALESCE(p_template->'settings', '{}'::jsonb)),
      'allowedOverrides', v_allowed
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_get_signature(p_token TEXT, p_card_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_org_id TEXT; v_settings JSONB;
BEGIN
    SELECT org_id INTO v_org_id FROM public.zuntra_cards WHERE id = p_card_id;
    IF v_org_id IS NULL THEN RAISE EXCEPTION 'Card not found or access denied.' USING ERRCODE = '42501'; END IF;
    PERFORM public.zuntra_require_workspace(p_token, v_org_id, 'member');
    SELECT settings INTO v_settings FROM public.zuntra_signatures WHERE card_id = p_card_id AND org_id = v_org_id;
    RETURN v_settings;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_save_signature(p_token TEXT, p_card_id TEXT, p_settings JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_org_id TEXT; v_clean JSONB;
BEGIN
    SELECT org_id INTO v_org_id FROM public.zuntra_cards WHERE id = p_card_id;
    IF v_org_id IS NULL THEN RAISE EXCEPTION 'Card not found or access denied.' USING ERRCODE = '42501'; END IF;
    PERFORM public.zuntra_require_workspace(p_token, v_org_id, 'member');
    v_clean := public.zuntra_validate_signature_settings(p_settings);
    INSERT INTO public.zuntra_signatures(card_id, org_id, settings, updated_at)
    VALUES (p_card_id, v_org_id, v_clean, now())
    ON CONFLICT (card_id) DO UPDATE SET org_id = EXCLUDED.org_id, settings = EXCLUDED.settings, updated_at = now();
    RETURN v_clean;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_get_team_signature(p_token TEXT, p_org_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_template JSONB;
BEGIN
    PERFORM public.zuntra_require_workspace(p_token, p_org_id, 'member');
    SELECT settings INTO v_template FROM public.zuntra_team_signatures WHERE org_id = p_org_id;
    RETURN v_template;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_save_team_signature(p_token TEXT, p_org_id TEXT, p_template JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_clean JSONB;
BEGIN
    PERFORM public.zuntra_require_workspace(p_token, p_org_id, 'admin');
    v_clean := public.zuntra_validate_team_signature(p_template);
    INSERT INTO public.zuntra_team_signatures(org_id, settings, updated_at)
    VALUES (p_org_id, v_clean, now())
    ON CONFLICT (org_id) DO UPDATE SET settings = EXCLUDED.settings, updated_at = now();
    RETURN v_clean;
END;
$$;

REVOKE ALL ON FUNCTION public.zuntra_validate_signature_settings(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.zuntra_validate_team_signature(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.zuntra_get_signature(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.zuntra_save_signature(TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.zuntra_get_team_signature(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.zuntra_save_team_signature(TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.zuntra_get_signature(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.zuntra_save_signature(TEXT, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.zuntra_get_team_signature(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.zuntra_save_team_signature(TEXT, TEXT, JSONB) TO anon, authenticated;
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
-- Event check-in: say who was already checked in and when, so door staff can tell a re-scan from a stranger
-- using someone else's pass. Behaviour is otherwise unchanged (still one check-in per pass, still staff only).

CREATE OR REPLACE FUNCTION zuntra_check_in(p_token TEXT, event_id TEXT, ticket TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev  zuntra_events%ROWTYPE;
    r     zuntra_registrations%ROWTYPE;
    v_ticket TEXT := trim(coalesce(ticket, ''));
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_check_in.event_id LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'member');
    IF v_ticket = '' OR length(v_ticket) > 254 THEN RAISE EXCEPTION 'Ticket not found.'; END IF;

    SELECT * INTO r FROM zuntra_registrations
     WHERE zuntra_registrations.event_id = zuntra_check_in.event_id
       AND (lower(ticket_code) = lower(v_ticket) OR lower(email) = lower(v_ticket))
     FOR UPDATE LIMIT 1;

    IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF r.checked_in THEN
        RAISE EXCEPTION '% was already checked in at % UTC.', r.name, to_char(r.checked_in_at AT TIME ZONE 'UTC', 'DD Mon HH24:MI');
    END IF;

    UPDATE zuntra_registrations SET checked_in = true, checked_in_at = now() WHERE id = r.id RETURNING * INTO r;
    RETURN to_jsonb(r);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) TO anon, authenticated;
-- Bring an attendee list from anywhere (Eventbrite, Luma, a spreadsheet) into an event, so passes, badges, check-in and
-- the attendance report all work for people who never used our registration page. Admin only: it ignores the public
-- form's capacity limit on purpose, because the list is the source of truth.
-- p_rows: [{"name":"Ada","email":"ada@x.com","company":"Acme","ticket_type":"vip"}, ...] (up to 2000)

CREATE OR REPLACE FUNCTION zuntra_import_registrations(p_token TEXT, p_event_id TEXT, p_rows JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev      zuntra_events%ROWTYPE;
    v_row     JSONB;
    v_idx     INT := 0;
    v_name    TEXT;
    v_email   TEXT;
    v_company TEXT;
    v_type    TEXT;
    v_code    TEXT;
    v_added   INT := 0;
    v_skipped INT := 0;
    v_invalid JSONB := '[]'::jsonb;
    v_count   INT;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE id = p_event_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'admin');
    IF p_rows IS NULL OR jsonb_typeof(p_rows) <> 'array' THEN RAISE EXCEPTION 'Send the attendees as a list.'; END IF;
    IF jsonb_array_length(p_rows) = 0 THEN RAISE EXCEPTION 'The list is empty.'; END IF;
    IF jsonb_array_length(p_rows) > 2000 THEN RAISE EXCEPTION 'Import up to 2000 attendees at a time.'; END IF;

    FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
        v_idx := v_idx + 1;
        v_name    := left(trim(coalesce(v_row->>'name', '')), 120);
        v_email   := lower(trim(coalesce(v_row->>'email', '')));
        v_company := left(trim(coalesce(v_row->>'company', '')), 120);
        v_type    := left(lower(trim(coalesce(NULLIF(v_row->>'ticket_type', ''), 'general'))), 50);

        IF v_name = '' OR length(v_email) < 3 OR length(v_email) > 254 OR v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN
            IF jsonb_array_length(v_invalid) < 20 THEN
                v_invalid := v_invalid || jsonb_build_object('row', v_idx, 'reason', CASE WHEN v_name = '' THEN 'Missing name' ELSE 'Invalid email' END);
            END IF;
            v_skipped := v_skipped + 1;
            CONTINUE;
        END IF;

        LOOP
            v_code := upper(substring(encode(extensions.gen_random_bytes(4), 'hex'), 1, 8));
            EXIT WHEN NOT EXISTS (SELECT 1 FROM zuntra_registrations WHERE ticket_code = v_code);
        END LOOP;

        INSERT INTO zuntra_registrations (event_id, ticket_code, name, email, company, ticket_type)
        VALUES (p_event_id, v_code, v_name, v_email, v_company, v_type)
        ON CONFLICT (event_id, email) DO NOTHING;
        GET DIAGNOSTICS v_count = ROW_COUNT;
        IF v_count = 1 THEN v_added := v_added + 1; ELSE v_skipped := v_skipped + 1; END IF;
    END LOOP;

    RETURN jsonb_build_object('added', v_added, 'skipped', v_skipped, 'invalid', v_invalid);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_import_registrations(TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_import_registrations(TEXT, TEXT, JSONB) TO anon, authenticated;
-- Blinq-style event badges: every attendee gets a digital card, the printed badge carries ONE QR that opens it, and the
-- same QR works at the door (staff scan it, we find the attendee through the card). The card shows only name, role,
-- company and event details. The admission code and the attendee's email are never put on the public card.

ALTER TABLE zuntra_registrations ADD COLUMN IF NOT EXISTS card_id TEXT REFERENCES zuntra_cards(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_zuntra_registrations_card ON zuntra_registrations(card_id) WHERE card_id IS NOT NULL;

CREATE OR REPLACE FUNCTION zuntra_create_event_cards(p_token TEXT, p_event_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev      zuntra_events%ROWTYPE;
    r         zuntra_registrations%ROWTYPE;
    v_base    TEXT;
    v_slug    TEXT;
    v_id      TEXT;
    v_created INT := 0;
    v_total   INT;
    v_dates   TEXT;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE id = p_event_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'admin');
    v_dates := CASE WHEN v_ev.start_at IS NULL THEN '' ELSE to_char(v_ev.start_at AT TIME ZONE 'UTC', 'Mon DD, YYYY') END;

    FOR r IN SELECT * FROM zuntra_registrations WHERE event_id = p_event_id AND card_id IS NULL ORDER BY created_at LIMIT 2000 LOOP
        v_base := left(trim(both '-' from regexp_replace(lower(r.name), '[^a-z0-9]+', '-', 'g')), 30);
        IF v_base = '' THEN v_base := 'guest'; END IF;
        LOOP
            v_slug := v_base || '-' || substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 5);
            EXIT WHEN NOT EXISTS (SELECT 1 FROM zuntra_cards WHERE slug = v_slug);
        END LOOP;
        v_id := gen_random_uuid()::text;
        INSERT INTO zuntra_cards (id, org_id, slug, template_id, is_active, name, title, department, bio, avatar_url, cover_url, theme, channels, meta)
        VALUES (v_id, v_ev.org_id, v_slug, 'event_pass', true, r.name, initcap(r.ticket_type), '', '', '', '', 'obsidian', '[]'::jsonb,
                jsonb_build_object('card_type', 'event_pass', 'company_name', r.company,
                                   'event_details', jsonb_build_object('event_name', v_ev.title, 'pass_role', initcap(r.ticket_type),
                                                                       'event_dates', v_dates, 'venue', v_ev.venue)));
        UPDATE zuntra_registrations SET card_id = v_id WHERE id = r.id;
        v_created := v_created + 1;
    END LOOP;
    SELECT count(*) INTO v_total FROM zuntra_registrations WHERE event_id = p_event_id;
    RETURN jsonb_build_object('created', v_created, 'total', v_total);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_create_event_cards(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_create_event_cards(TEXT, TEXT) TO anon, authenticated;

-- What the badge printer needs: who, and the slug of their card.
CREATE OR REPLACE FUNCTION zuntra_event_badges(p_token TEXT, p_event_id TEXT)
RETURNS TABLE (registration_id TEXT, name TEXT, company TEXT, ticket_type TEXT, slug TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_org TEXT;
BEGIN
    SELECT org_id INTO v_org FROM zuntra_events WHERE id = p_event_id;
    IF v_org IS NULL THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_org, 'member');
    RETURN QUERY
    SELECT r.id, r.name, r.company, r.ticket_type, c.slug
      FROM zuntra_registrations r JOIN zuntra_cards c ON c.id = r.card_id
     WHERE r.event_id = p_event_id ORDER BY r.name;
END;
$$;
REVOKE ALL ON FUNCTION zuntra_event_badges(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_event_badges(TEXT, TEXT) TO anon, authenticated;

-- Door check-in also accepts "card:<slug>", what a scan of the badge QR becomes. Only cards of this event's workspace match.
CREATE OR REPLACE FUNCTION zuntra_check_in(p_token TEXT, event_id TEXT, ticket TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev  zuntra_events%ROWTYPE;
    r     zuntra_registrations%ROWTYPE;
    v_ticket TEXT := trim(coalesce(ticket, ''));
    v_slug TEXT := '';
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_check_in.event_id LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'member');
    IF v_ticket = '' OR length(v_ticket) > 254 THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF lower(v_ticket) LIKE 'card:%' THEN v_slug := lower(substr(v_ticket, 6)); END IF;

    SELECT * INTO r FROM zuntra_registrations
     WHERE zuntra_registrations.event_id = zuntra_check_in.event_id
       AND (lower(ticket_code) = lower(v_ticket) OR lower(email) = lower(v_ticket)
            OR (v_slug <> '' AND card_id = (SELECT c.id FROM zuntra_cards c WHERE c.slug = v_slug AND c.org_id = v_ev.org_id)))
     FOR UPDATE LIMIT 1;

    IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF r.checked_in THEN
        RAISE EXCEPTION '% was already checked in at % UTC.', r.name, to_char(r.checked_in_at AT TIME ZONE 'UTC', 'DD Mon HH24:MI');
    END IF;

    UPDATE zuntra_registrations SET checked_in = true, checked_in_at = now() WHERE id = r.id RETURNING * INTO r;
    RETURN to_jsonb(r);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) TO anon, authenticated;
-- Safe card hand-over: the organizer creates an attendee's card, we email that attendee a private link, they prove they own
-- the mailbox with a 6 digit code, then sign in or create an account with that same email, and only then does the card move
-- into their own workspace. Nobody else (including the organizer) can complete a claim, because the code only ever goes to the
-- attendee's inbox.
--
--   token  : 256 bit random, only a hash is stored, valid 90 days, one use
--   code   : 6 digits, hashed, valid 10 minutes, 5 tries, at most 5 codes a day, one a minute
--   grant  : 128 bit proof that the code was right, hashed, valid 15 minutes, needed to finish
--
-- Raw tokens and codes are created and mailed by the `card-claim` edge function (service role) and never reach a browser or a log.

CREATE TABLE IF NOT EXISTS zuntra_card_claims (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id  TEXT        NOT NULL UNIQUE REFERENCES zuntra_registrations(id) ON DELETE CASCADE,
    card_id          TEXT        NOT NULL REFERENCES zuntra_cards(id) ON DELETE CASCADE,
    email            TEXT        NOT NULL,
    status           TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'claimed')),
    token_hash       TEXT        UNIQUE,
    expires_at       TIMESTAMPTZ,
    sent_at          TIMESTAMPTZ,
    otp_hash         TEXT,
    otp_expires_at   TIMESTAMPTZ,
    otp_attempts     INT         NOT NULL DEFAULT 0,
    otp_sends        INT         NOT NULL DEFAULT 0,
    otp_window_start TIMESTAMPTZ,
    last_otp_at      TIMESTAMPTZ,
    grant_hash       TEXT,
    grant_expires_at TIMESTAMPTZ,
    claimed_by       UUID,
    claimed_at       TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE zuntra_card_claims ENABLE ROW LEVEL SECURITY;

-- Door check-in by badge QR must keep working after a card moves to its owner's workspace, so match through the registration.
CREATE OR REPLACE FUNCTION zuntra_check_in(p_token TEXT, event_id TEXT, ticket TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev  zuntra_events%ROWTYPE;
    r     zuntra_registrations%ROWTYPE;
    v_ticket TEXT := trim(coalesce(ticket, ''));
    v_slug TEXT := '';
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_check_in.event_id LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'member');
    IF v_ticket = '' OR length(v_ticket) > 254 THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF lower(v_ticket) LIKE 'card:%' THEN v_slug := lower(substr(v_ticket, 6)); END IF;

    SELECT * INTO r FROM zuntra_registrations
     WHERE zuntra_registrations.event_id = zuntra_check_in.event_id
       AND (lower(ticket_code) = lower(v_ticket) OR lower(email) = lower(v_ticket)
            OR (v_slug <> '' AND card_id = (SELECT c.id FROM zuntra_cards c WHERE c.slug = v_slug)))
     FOR UPDATE LIMIT 1;

    IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF r.checked_in THEN
        RAISE EXCEPTION '% was already checked in at % UTC.', r.name, to_char(r.checked_in_at AT TIME ZONE 'UTC', 'DD Mon HH24:MI');
    END IF;

    UPDATE zuntra_registrations SET checked_in = true, checked_in_at = now() WHERE id = r.id RETURNING * INTO r;
    RETURN to_jsonb(r);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) TO anon, authenticated;

-- Internal: the live claim for a token, or nothing. Every failure looks the same to the caller.
CREATE OR REPLACE FUNCTION zuntra_find_claim(p_token TEXT)
RETURNS zuntra_card_claims
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
    SELECT c.* FROM zuntra_card_claims c
     WHERE length(coalesce(p_token, '')) BETWEEN 20 AND 200
       AND c.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
       AND c.status = 'pending' AND c.expires_at > now();
$$;

-- Organizer: make sure every attendee that has a card also has a claim record, and say which ones still need an email.
CREATE OR REPLACE FUNCTION zuntra_prepare_card_claims(p_token TEXT, p_event_id TEXT, p_limit INT DEFAULT 100)
RETURNS TABLE (claim_id UUID, name TEXT, email TEXT, event_title TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_ev zuntra_events%ROWTYPE;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE id = p_event_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'admin');
    INSERT INTO zuntra_card_claims (registration_id, card_id, email)
    SELECT r.id, r.card_id, r.email FROM zuntra_registrations r
     WHERE r.event_id = p_event_id AND r.card_id IS NOT NULL
    ON CONFLICT (registration_id) DO NOTHING;
    RETURN QUERY
    SELECT c.id, r.name, c.email, v_ev.title
      FROM zuntra_card_claims c JOIN zuntra_registrations r ON r.id = c.registration_id
     WHERE r.event_id = p_event_id AND c.status = 'pending' AND c.sent_at IS NULL
     ORDER BY c.created_at LIMIT LEAST(GREATEST(p_limit, 1), 200);
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_card_claim_status(p_token TEXT, p_event_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_org TEXT;
BEGIN
    SELECT org_id INTO v_org FROM zuntra_events WHERE id = p_event_id;
    IF v_org IS NULL THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_org, 'member');
    RETURN jsonb_build_object(
        'with_card', (SELECT count(*) FROM zuntra_registrations WHERE event_id = p_event_id AND card_id IS NOT NULL),
        'unsent',    (SELECT count(*) FROM zuntra_registrations r WHERE r.event_id = p_event_id AND r.card_id IS NOT NULL
                       AND NOT EXISTS (SELECT 1 FROM zuntra_card_claims c WHERE c.registration_id = r.id AND c.sent_at IS NOT NULL)),
        'sent',      (SELECT count(*) FROM zuntra_card_claims c JOIN zuntra_registrations r ON r.id = c.registration_id WHERE r.event_id = p_event_id AND c.status = 'pending' AND c.sent_at IS NOT NULL),
        'claimed',   (SELECT count(*) FROM zuntra_card_claims c JOIN zuntra_registrations r ON r.id = c.registration_id WHERE r.event_id = p_event_id AND c.status = 'claimed'));
END;
$$;

-- Edge function only: store the hash of a freshly minted token (90 days, one use). Re-sending replaces the old link.
CREATE OR REPLACE FUNCTION zuntra_set_claim_token(p_claim_id UUID, p_raw_token TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    IF length(coalesce(p_raw_token, '')) < 32 THEN RAISE EXCEPTION 'Token too short.'; END IF;
    UPDATE zuntra_card_claims SET token_hash = encode(extensions.digest(p_raw_token, 'sha256'), 'hex'),
           expires_at = now() + INTERVAL '90 days', otp_hash = NULL, grant_hash = NULL, otp_attempts = 0
     WHERE id = p_claim_id AND status = 'pending';
    IF NOT FOUND THEN RAISE EXCEPTION 'Claim not found.'; END IF;
END;
$$;

-- Edge function only: called after the email was really accepted by the mail provider, so a failed send is retried, not lost.
CREATE OR REPLACE FUNCTION zuntra_mark_claim_sent(p_claim_id UUID)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public, extensions AS $$
    UPDATE zuntra_card_claims SET sent_at = now() WHERE id = p_claim_id AND status = 'pending';
$$;

-- Public: what the link is for (no secrets), so the page can say "This card is for Ada at Acme".
CREATE OR REPLACE FUNCTION zuntra_claim_preview(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_card zuntra_cards;
    v_event TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    SELECT * INTO v_card FROM zuntra_cards WHERE id = c.card_id;
    SELECT e.title INTO v_event FROM zuntra_registrations r JOIN zuntra_events e ON e.id = r.event_id WHERE r.id = c.registration_id;
    RETURN jsonb_build_object('name', v_card.name, 'role', v_card.title, 'company', v_card.meta->>'company_name', 'event', v_event,
        'slug', v_card.slug, 'email_hint', left(c.email, 1) || '***@' || split_part(c.email, '@', 2));
END;
$$;

-- Edge function only: mint a 6 digit code for the mailbox on file. Throttled: one a minute, five a day.
CREATE OR REPLACE FUNCTION zuntra_claim_issue_otp(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_otp TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    IF c.last_otp_at IS NOT NULL AND c.last_otp_at > now() - INTERVAL '1 minute' THEN RAISE EXCEPTION 'Please wait a minute before asking for another code.'; END IF;
    IF c.otp_window_start IS NULL OR c.otp_window_start < now() - INTERVAL '24 hours' THEN
        c.otp_window_start := now(); c.otp_sends := 0;
    END IF;
    IF c.otp_sends >= 5 THEN RAISE EXCEPTION 'Too many codes requested. Try again tomorrow.'; END IF;
    v_otp := lpad((abs(('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
    UPDATE zuntra_card_claims SET otp_hash = encode(extensions.digest(v_otp || c.id::text, 'sha256'), 'hex'),
           otp_expires_at = now() + INTERVAL '10 minutes', otp_attempts = 0, otp_sends = c.otp_sends + 1,
           otp_window_start = c.otp_window_start, last_otp_at = now(), grant_hash = NULL
     WHERE id = c.id;
    RETURN jsonb_build_object('email', c.email, 'otp', v_otp, 'name', (SELECT name FROM zuntra_cards WHERE id = c.card_id));
END;
$$;

-- Public: check the code. A wrong code is an answer, not an error, so the try counter is saved.
CREATE OR REPLACE FUNCTION zuntra_claim_verify_otp(p_token TEXT, p_otp TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_grant TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    IF c.otp_hash IS NULL OR c.otp_expires_at < now() THEN
        RETURN jsonb_build_object('ok', false, 'message', 'That code has expired. Ask for a new one.', 'attempts_left', 0);
    END IF;
    IF c.otp_attempts >= 5 THEN
        RETURN jsonb_build_object('ok', false, 'message', 'Too many wrong tries. Ask for a new code.', 'attempts_left', 0);
    END IF;
    IF encode(extensions.digest(trim(coalesce(p_otp, '')) || c.id::text, 'sha256'), 'hex') <> c.otp_hash THEN
        UPDATE zuntra_card_claims SET otp_attempts = otp_attempts + 1 WHERE id = c.id;
        RETURN jsonb_build_object('ok', false, 'message', 'That code is not right.', 'attempts_left', GREATEST(4 - c.otp_attempts, 0));
    END IF;
    v_grant := encode(extensions.gen_random_bytes(16), 'hex');
    UPDATE zuntra_card_claims SET otp_hash = NULL, otp_attempts = 0, grant_hash = encode(extensions.digest(v_grant, 'sha256'), 'hex'),
           grant_expires_at = now() + INTERVAL '15 minutes' WHERE id = c.id;
    RETURN jsonb_build_object('ok', true, 'grant', v_grant);
END;
$$;

-- Public (needs a signed-in session): finish the claim. The account must use the same email the card was sent to.
CREATE OR REPLACE FUNCTION zuntra_claim_complete(p_token TEXT, p_grant TEXT, p_session TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_uid UUID;
    v_email TEXT;
    v_name TEXT;
    v_ws TEXT;
    v_slug TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    IF c.grant_hash IS NULL OR c.grant_expires_at < now()
       OR c.grant_hash <> encode(extensions.digest(coalesce(p_grant, ''), 'sha256'), 'hex') THEN
        RAISE EXCEPTION 'Confirm your email with the code first.';
    END IF;
    v_uid := zuntra_require_user(p_session);
    SELECT lower(email), full_name INTO v_email, v_name FROM zuntra_user_accounts WHERE id = v_uid;
    IF v_email IS DISTINCT FROM lower(c.email) THEN RAISE EXCEPTION 'Sign in with the email address this card was sent to.'; END IF;

    SELECT w.id INTO v_ws FROM zuntra_workspaces w JOIN zuntra_workspace_members m ON m.workspace_id = w.id
     WHERE m.user_id = v_uid AND m.role = 'owner' AND m.status = 'active' ORDER BY w.created_at LIMIT 1;
    IF v_ws IS NULL THEN
        v_ws := gen_random_uuid()::text;
        INSERT INTO zuntra_workspaces (id, zuntra_owner_id, name, slug, purpose, primary_color, secondary_color, default_theme)
        VALUES (v_ws, v_uid, COALESCE(NULLIF(trim(v_name), ''), 'My cards'), 'cards-' || substr(md5(random()::text), 1, 8), 'individual', '#d6f279', '#60794c', 'ivory');
        INSERT INTO zuntra_workspace_members (workspace_id, user_id, email, role, status) VALUES (v_ws, v_uid, v_email, 'owner', 'active');
    END IF;

    UPDATE zuntra_cards SET org_id = v_ws, updated_at = now() WHERE id = c.card_id RETURNING slug INTO v_slug;
    IF v_slug IS NULL THEN RAISE EXCEPTION 'This card no longer exists.'; END IF;
    UPDATE zuntra_card_claims SET status = 'claimed', claimed_by = v_uid, claimed_at = now(),
           token_hash = NULL, otp_hash = NULL, grant_hash = NULL WHERE id = c.id;
    RETURN jsonb_build_object('card_id', c.card_id, 'slug', v_slug, 'workspace_id', v_ws);
END;
$$;

DO $$
DECLARE f TEXT;
BEGIN
    FOREACH f IN ARRAY ARRAY[
        'zuntra_prepare_card_claims(TEXT,TEXT,INT)', 'zuntra_card_claim_status(TEXT,TEXT)',
        'zuntra_claim_preview(TEXT)', 'zuntra_claim_verify_otp(TEXT,TEXT)', 'zuntra_claim_complete(TEXT,TEXT,TEXT)'
    ] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', f);
    END LOOP;
    -- Secrets are minted only by the edge function (service role). A browser can never call these.
    FOREACH f IN ARRAY ARRAY['zuntra_set_claim_token(UUID,TEXT)', 'zuntra_mark_claim_sent(UUID)', 'zuntra_claim_issue_otp(TEXT)', 'zuntra_find_claim(TEXT)'] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon, authenticated', f);
    END LOOP;
    GRANT EXECUTE ON FUNCTION zuntra_set_claim_token(UUID, TEXT) TO service_role;
    GRANT EXECUTE ON FUNCTION zuntra_mark_claim_sent(UUID) TO service_role;
    GRANT EXECUTE ON FUNCTION zuntra_claim_issue_otp(TEXT) TO service_role;
END $$;
