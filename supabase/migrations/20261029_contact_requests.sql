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
