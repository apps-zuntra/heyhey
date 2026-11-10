-- Migration: 20261030_harden_anonymous_rpcs.sql
-- Hardens public anonymous write endpoints:
-- 1. zuntra_exchange_contact: validation, length caps, 24h deduplication, and rate limiting.
-- 2. zuntra_log_card_event: event_type whitelist, 2KB metadata cap, and per-card rate limiting.
-- 3. zuntra_register_event: length caps, ticket_type whitelist, capacity enforcement, and generic duplicate message.
-- 4. zuntra_public_event: explicit public columns, removing internal org_id and meta.

-- Add source_ip column to zuntra_leads if not present
ALTER TABLE zuntra_leads ADD COLUMN IF NOT EXISTS source_ip TEXT;

-- ──────────────────────────────────────────────────────────────────────────────
-- 1. zuntra_exchange_contact
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_exchange_contact(
    card_id         TEXT,
    contact_name    TEXT,
    contact_email   TEXT,
    contact_phone   TEXT   DEFAULT '',
    contact_company TEXT   DEFAULT '',
    contact_note    TEXT   DEFAULT ''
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
BEGIN
    -- Only active cards accept contacts
    IF NOT EXISTS (SELECT 1 FROM zuntra_cards WHERE id = card_id AND is_active = true) THEN
        RAISE EXCEPTION 'This card is not currently accepting contact exchanges.' USING ERRCODE = 'P0001';
    END IF;

    v_name := trim(coalesce(contact_name, ''));
    v_email := lower(trim(coalesce(contact_email, '')));
    v_phone := trim(coalesce(contact_phone, ''));
    v_company := trim(coalesce(contact_company, ''));
    v_note := trim(coalesce(contact_note, ''));

    -- Validation: Name 1 to 120 characters
    IF length(v_name) < 1 OR length(v_name) > 120 THEN
        RAISE EXCEPTION 'Name must be between 1 and 120 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Validation: Email format and length 3 to 254 characters
    IF length(v_email) < 3 OR length(v_email) > 254 OR v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN
        RAISE EXCEPTION 'Enter a valid email address.' USING ERRCODE = 'P0001';
    END IF;

    -- Validation: Phone max 50 characters
    IF length(v_phone) > 50 THEN
        RAISE EXCEPTION 'Phone number must not exceed 50 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Validation: Company max 120 characters
    IF length(v_company) > 120 THEN
        RAISE EXCEPTION 'Company name must not exceed 120 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Validation: Note max 2000 characters
    IF length(v_note) > 2000 THEN
        RAISE EXCEPTION 'Note must not exceed 2000 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Deduplication: ignore exact duplicates for the same card and email within 24 hours
    IF EXISTS (
        SELECT 1 FROM zuntra_leads
        WHERE zuntra_leads.card_id = zuntra_exchange_contact.card_id
          AND zuntra_leads.contact_email = v_email
          AND zuntra_leads.created_at > now() - INTERVAL '24 hours'
    ) THEN
        RETURN;
    END IF;

    -- Extract client IP from request.headers if present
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

    -- Rate limiting
    IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
        SELECT count(*) INTO v_recent_source
        FROM zuntra_leads
        WHERE source_ip = v_source_ip
          AND created_at > now() - INTERVAL '1 hour';

        IF v_recent_source >= 15 THEN
            RAISE EXCEPTION 'Too many contact exchanges from this source. Please try again later.' USING ERRCODE = 'P0001';
        END IF;
    ELSE
        -- Degrade to per-card rate limit when IP is not passed in headers
        SELECT count(*) INTO v_recent_card
        FROM zuntra_leads
        WHERE zuntra_leads.card_id = zuntra_exchange_contact.card_id
          AND created_at > now() - INTERVAL '1 hour';

        IF v_recent_card >= 30 THEN
            RAISE EXCEPTION 'Too many contact exchanges for this card. Please try again later.' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    INSERT INTO zuntra_leads (card_id, contact_name, contact_email, contact_phone, contact_company, contact_note, source_ip)
    VALUES (card_id, v_name, v_email, v_phone, v_company, v_note, v_source_ip);
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 2. zuntra_log_card_event
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_log_card_event(
    card_id        TEXT,
    event_type     TEXT,
    event_metadata JSONB DEFAULT '{}'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_recent_count INT;
BEGIN
    -- Silently ignore if card is inactive or does not exist
    IF NOT EXISTS (SELECT 1 FROM zuntra_cards WHERE id = card_id AND is_active = true) THEN
        RETURN;
    END IF;

    -- Allow only the event types the application emits
    IF event_type NOT IN (
        'view', 'qr_scan', 'save_contact', 'exchange_contact', 'share',
        'email_click', 'phone_click', 'linkedin_click', 'website_click',
        'calendar_click', 'showcase_click'
    ) THEN
        RAISE EXCEPTION 'Invalid card event type: %', event_type USING ERRCODE = 'P0001';
    END IF;

    -- Cap event_metadata size at 2 KB (2048 bytes)
    IF pg_column_size(coalesce(event_metadata, '{}'::jsonb)) > 2048 THEN
        RAISE EXCEPTION 'Event metadata exceeds the 2 KB limit.' USING ERRCODE = 'P0001';
    END IF;

    -- Rate limit per card: max 60 events per minute
    SELECT count(*) INTO v_recent_count
    FROM zuntra_card_events
    WHERE zuntra_card_events.card_id = zuntra_log_card_event.card_id
      AND created_at > now() - INTERVAL '1 minute';

    IF v_recent_count >= 60 THEN
        RAISE EXCEPTION 'Card event rate limit exceeded. Please try again shortly.' USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO zuntra_card_events (card_id, event_type, event_metadata)
    VALUES (card_id, event_type, coalesce(event_metadata, '{}'::jsonb));
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 3. zuntra_register_event
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_register_event(
    event_id         TEXT,
    attendee_name    TEXT,
    attendee_email   TEXT,
    attendee_company TEXT DEFAULT '',
    ticket_type      TEXT DEFAULT 'general'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev           zuntra_events%ROWTYPE;
    v_reg          zuntra_registrations%ROWTYPE;
    v_id           TEXT;
    v_code         TEXT;
    v_name         TEXT;
    v_email        TEXT;
    v_company      TEXT;
    v_ticket_type  TEXT;
    v_valid_ticket BOOLEAN := false;
    v_capacity     INT := NULL;
    v_current_count INT;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_register_event.event_id AND is_public = true LIMIT 1;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Event not found or registration closed.' USING ERRCODE = 'P0001';
    END IF;

    v_name := trim(coalesce(attendee_name, ''));
    v_email := lower(trim(coalesce(attendee_email, '')));
    v_company := trim(coalesce(attendee_company, ''));
    v_ticket_type := lower(trim(coalesce(ticket_type, 'general')));
    IF v_ticket_type = '' THEN
        v_ticket_type := 'general';
    END IF;

    -- Validation: Name 1 to 120 characters
    IF length(v_name) < 1 OR length(v_name) > 120 THEN
        RAISE EXCEPTION 'Name must be between 1 and 120 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Validation: Email format and length 3 to 254 characters
    IF length(v_email) < 3 OR length(v_email) > 254 OR v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN
        RAISE EXCEPTION 'Enter a valid email address.' USING ERRCODE = 'P0001';
    END IF;

    -- Validation: Company max 120 characters
    IF length(v_company) > 120 THEN
        RAISE EXCEPTION 'Company name must not exceed 120 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Validation: Ticket type length cap 50 characters
    IF length(v_ticket_type) > 50 THEN
        RAISE EXCEPTION 'Ticket type must not exceed 50 characters.' USING ERRCODE = 'P0001';
    END IF;

    -- Validate ticket_type against known tiers or event-configured tiers
    v_valid_ticket := v_ticket_type IN ('general', 'vip', 'speaker', 'sponsor', 'student', 'press', 'attendee');
    IF NOT v_valid_ticket AND v_ev.meta ? 'ticket_types' AND jsonb_typeof(v_ev.meta->'ticket_types') = 'array' THEN
        SELECT EXISTS (
            SELECT 1 FROM jsonb_array_elements(v_ev.meta->'ticket_types') elem
            WHERE lower(trim(coalesce(elem->>'name', elem->>'id', ''))) = v_ticket_type
        ) INTO v_valid_ticket;
    END IF;

    IF NOT v_valid_ticket THEN
        RAISE EXCEPTION 'Please select a valid ticket type.' USING ERRCODE = 'P0001';
    END IF;

    -- Duplicate check: generic message to prevent attendee enumeration
    IF EXISTS (
        SELECT 1 FROM zuntra_registrations
        WHERE zuntra_registrations.event_id = zuntra_register_event.event_id
          AND email = v_email
    ) THEN
        RAISE EXCEPTION 'Registration received. If this email is new, your pass details will be issued.' USING ERRCODE = 'P0001';
    END IF;

    -- Capacity check: enforce optional capacity configured in event meta
    IF (v_ev.meta ? 'capacity' AND (v_ev.meta->>'capacity') ~ '^\d+$' AND (v_ev.meta->>'capacity')::int > 0) THEN
        v_capacity := (v_ev.meta->>'capacity')::int;
    ELSIF (v_ev.meta ? 'max_capacity' AND (v_ev.meta->>'max_capacity') ~ '^\d+$' AND (v_ev.meta->>'max_capacity')::int > 0) THEN
        v_capacity := (v_ev.meta->>'max_capacity')::int;
    END IF;

    IF v_capacity IS NOT NULL THEN
        SELECT count(*) INTO v_current_count FROM zuntra_registrations WHERE zuntra_registrations.event_id = v_ev.id;
        IF v_current_count >= v_capacity THEN
            RAISE EXCEPTION 'Registration closed: event capacity reached.' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    v_id   := gen_random_uuid()::text;
    v_code := upper(substring(encode(extensions.gen_random_bytes(4), 'hex'), 1, 8));

    INSERT INTO zuntra_registrations (id, event_id, ticket_code, name, email, company, ticket_type)
    VALUES (v_id, zuntra_register_event.event_id, v_code, v_name, v_email, v_company, v_ticket_type)
    RETURNING * INTO v_reg;

    RETURN to_jsonb(v_reg);
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 4. zuntra_public_event
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_public_event(event_slug TEXT)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
    SELECT jsonb_build_object(
        'id', e.id,
        'slug', e.slug,
        'title', e.title,
        'description', e.description,
        'venue', e.venue,
        'start_at', e.start_at,
        'end_at', e.end_at,
        'cover_url', e.cover_url,
        'ticket_types', coalesce(e.meta->'ticket_types', '[]'::jsonb)
    )
    FROM zuntra_events e
    WHERE slug = event_slug AND is_public = true
    LIMIT 1;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- Grants
-- ──────────────────────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION zuntra_exchange_contact(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_exchange_contact(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION zuntra_log_card_event(TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_log_card_event(TEXT, TEXT, JSONB) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION zuntra_register_event(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_register_event(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION zuntra_public_event(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_public_event(TEXT) TO anon, authenticated, service_role;
