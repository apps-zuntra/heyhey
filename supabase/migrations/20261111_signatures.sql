-- Persist email-signature settings per card. Tables remain closed to the Data API;
-- callers must use the token-authorized RPCs below.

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

    SELECT key INTO v_key
      FROM jsonb_object_keys(p_settings) AS key
     WHERE key <> ALL (ARRAY[
       'sigStyle','signatureSize','font','pickedAccent','visibleFields',
       'saveLabel','includePromoBanner','promoText','promoUrl','promoBgColor',
       'campaignImageUrl','campaignLinkUrl','campaignAltText','campaignStartDate','campaignEndDate'
     ]::TEXT[])
     LIMIT 1;
    IF v_key IS NOT NULL THEN
        RAISE EXCEPTION 'Unknown signature setting: %', v_key;
    END IF;

    IF p_settings ? 'sigStyle' AND p_settings->>'sigStyle' NOT IN ('executive_banner','modern_compact','promo_strip') THEN
        RAISE EXCEPTION 'Choose a valid signature layout.';
    END IF;
    IF p_settings ? 'signatureSize' AND p_settings->>'signatureSize' NOT IN ('small','medium','large') THEN
        RAISE EXCEPTION 'Choose a valid signature size.';
    END IF;
    IF p_settings ? 'font' AND p_settings->>'font' NOT IN ('Arial','Georgia','Trebuchet MS') THEN
        RAISE EXCEPTION 'Choose a valid signature font.';
    END IF;

    FOREACH v_key IN ARRAY ARRAY['pickedAccent','promoBgColor'] LOOP
        IF p_settings ? v_key THEN
            v_text := p_settings->>v_key;
            IF v_text <> '' AND v_text !~ '^#[0-9A-Fa-f]{6}$' THEN
                RAISE EXCEPTION '% must be a six-digit hex colour.', v_key;
            END IF;
        END IF;
    END LOOP;

    FOREACH v_key IN ARRAY ARRAY['promoUrl','campaignImageUrl','campaignLinkUrl'] LOOP
      IF p_settings ? v_key THEN
        v_text := trim(p_settings->>v_key);
        IF v_text <> '' AND v_text !~ '^https://[^[:space:]]+$' THEN
            RAISE EXCEPTION 'Signature links must use https.';
        END IF;
      END IF;
    END LOOP;

    IF p_settings ? 'visibleFields' THEN
        IF jsonb_typeof(p_settings->'visibleFields') <> 'object' THEN
            RAISE EXCEPTION 'Visible fields must be an object.';
        END IF;
        FOR v_key, v_value IN SELECT key, value FROM jsonb_each(p_settings->'visibleFields') LOOP
            IF v_key <> ALL (ARRAY['phone','email','website','location','linkedin','instagram','whatsapp','calendar']::TEXT[]) THEN
                RAISE EXCEPTION 'Unknown signature field: %', v_key;
            END IF;
            IF jsonb_typeof(v_value) <> 'boolean' THEN
                RAISE EXCEPTION 'Signature field choices must be true or false.';
            END IF;
        END LOOP;
    END IF;

    IF p_settings ? 'includePromoBanner' AND jsonb_typeof(p_settings->'includePromoBanner') <> 'boolean' THEN
        RAISE EXCEPTION 'Banner visibility must be true or false.';
    END IF;
    IF length(COALESCE(p_settings->>'saveLabel','')) > 40 THEN RAISE EXCEPTION 'Button label is too long.'; END IF;
    IF length(COALESCE(p_settings->>'promoText','')) > 120 THEN RAISE EXCEPTION 'Banner text is too long.'; END IF;
    IF length(COALESCE(p_settings->>'campaignAltText','')) > 160 THEN RAISE EXCEPTION 'Campaign image description is too long.'; END IF;
    IF length(COALESCE(p_settings->>'campaignImageUrl','')) > 500 OR length(COALESCE(p_settings->>'campaignLinkUrl','')) > 500 THEN RAISE EXCEPTION 'Campaign URL is too long.'; END IF;
    FOREACH v_key IN ARRAY ARRAY['campaignStartDate','campaignEndDate'] LOOP
      IF p_settings ? v_key THEN
        v_text := p_settings->>v_key;
        IF v_text <> '' THEN
          IF v_text !~ '^\d{4}-\d{2}-\d{2}$' THEN
            RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.';
          END IF;
          BEGIN
            IF to_char(v_text::DATE, 'YYYY-MM-DD') <> v_text THEN
              RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.';
            END IF;
          EXCEPTION
            WHEN datetime_field_overflow OR invalid_datetime_format THEN
              RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.';
          END;
        END IF;
      END IF;
    END LOOP;
    IF NULLIF(p_settings->>'campaignStartDate','') IS NOT NULL AND NULLIF(p_settings->>'campaignEndDate','') IS NOT NULL
       AND (p_settings->>'campaignEndDate') < (p_settings->>'campaignStartDate') THEN
      RAISE EXCEPTION 'Campaign end date must be on or after the start date.';
    END IF;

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
    IF p_template IS NULL OR jsonb_typeof(p_template) <> 'object' THEN
        RAISE EXCEPTION 'Team signature template must be an object.';
    END IF;
    IF octet_length(convert_to(p_template::text, 'UTF8')) >= 8192 THEN
        RAISE EXCEPTION 'Team signature template must be smaller than 8 KB.';
    END IF;
    SELECT key INTO v_key FROM jsonb_object_keys(p_template) AS key
     WHERE key <> ALL (ARRAY['enabled','settings','allowedOverrides']::TEXT[]) LIMIT 1;
    IF v_key IS NOT NULL THEN RAISE EXCEPTION 'Unknown team signature setting: %', v_key; END IF;
    IF p_template ? 'enabled' AND jsonb_typeof(p_template->'enabled') <> 'boolean' THEN
        RAISE EXCEPTION 'Team signature status must be true or false.';
    END IF;
    IF p_template ? 'allowedOverrides' AND jsonb_typeof(p_template->'allowedOverrides') <> 'array' THEN
        RAISE EXCEPTION 'Allowed signature overrides must be a list.';
    END IF;
    FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_template->'allowedOverrides', '[]'::jsonb)) LOOP
        IF jsonb_typeof(v_item) <> 'string' THEN RAISE EXCEPTION 'Choose valid signature override groups.'; END IF;
        v_group := v_item #>> '{}';
        IF v_group NOT IN ('layout','brand','fields','button','campaign') THEN
            RAISE EXCEPTION 'Unknown signature override group: %', v_group;
        END IF;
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
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_org_id TEXT;
    v_settings JSONB;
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
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_org_id TEXT;
    v_clean JSONB;
BEGIN
    SELECT org_id INTO v_org_id FROM public.zuntra_cards WHERE id = p_card_id;
    IF v_org_id IS NULL THEN RAISE EXCEPTION 'Card not found or access denied.' USING ERRCODE = '42501'; END IF;
    PERFORM public.zuntra_require_workspace(p_token, v_org_id, 'member');
    v_clean := public.zuntra_validate_signature_settings(p_settings);
    INSERT INTO public.zuntra_signatures(card_id, org_id, settings, updated_at)
    VALUES (p_card_id, v_org_id, v_clean, now())
    ON CONFLICT (card_id) DO UPDATE
      SET org_id = EXCLUDED.org_id, settings = EXCLUDED.settings, updated_at = now();
    RETURN v_clean;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_get_team_signature(p_token TEXT, p_org_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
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
LANGUAGE plpgsql
SECURITY DEFINER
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
