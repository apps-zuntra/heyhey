-- Sample contacts so a new workspace is not blank. They are marked (tag "Sample" and hidden_data.sample) and can be
-- cleared in one step. Clearing removes only rows carrying the marker, never a contact someone really exchanged.
BEGIN;

CREATE OR REPLACE FUNCTION zuntra_load_sample_contacts(p_token TEXT, p_org_id TEXT)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_card TEXT;
  v_count INTEGER := 0;
BEGIN
  PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');

  SELECT id INTO v_card FROM zuntra_cards WHERE org_id = p_org_id ORDER BY created_at LIMIT 1;
  IF v_card IS NULL THEN RAISE EXCEPTION 'Create a card first, then add sample contacts to it.'; END IF;

  IF EXISTS (SELECT 1 FROM zuntra_leads l JOIN zuntra_cards c ON c.id = l.card_id
              WHERE c.org_id = p_org_id AND l.deleted_at IS NULL AND l.hidden_data ? 'sample') THEN
    RETURN 0;
  END IF;

  INSERT INTO zuntra_leads (card_id, contact_name, contact_email, contact_phone, contact_company, contact_note, status, tags, hidden_data, created_at, updated_at)
  SELECT v_card, s.n, s.e, s.p, s.c, s.note, s.st, '["Sample"]'::jsonb, '{"sample": true}'::jsonb,
         now() - (s.days || ' days')::interval, now() - (s.days || ' days')::interval
    FROM (VALUES
      ('Maya Thompson',  'maya.thompson@sample.example',  '+1 415 555 0142', 'Northwind Studio', 'Met at the product meetup. Wants a quote for the team plan.', 'new',       0),
      ('Daniel Okafor',  'daniel.okafor@sample.example',  '+44 20 7946 0321', 'Brightline Labs',  'Asked for a follow-up call next week.',                         'contacted', 2),
      ('Sofia Reyes',    'sofia.reyes@sample.example',    '',                'Reyes & Co',       'Interested in cards for her sales team.',                        'qualified', 4),
      ('Liam Chen',      'liam.chen@sample.example',      '+65 6555 0187',   'Harbor Ventures',  'Introduced by a mutual contact.',                                'won',       7),
      ('Aisha Rahman',   'aisha.rahman@sample.example',   '',                '',                 'Scanned the QR code at the conference booth.',                   'new',       9),
      ('Tom Becker',     'tom.becker@sample.example',     '+49 30 555 0110', 'Becker Design',    'Not a fit right now.',                                           'lost',      12)
    ) AS s(n, e, p, c, note, st, days);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_clear_sample_contacts(p_token TEXT, p_org_id TEXT)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
  DELETE FROM zuntra_leads l USING zuntra_cards c
   WHERE c.id = l.card_id AND c.org_id = p_org_id AND l.hidden_data ? 'sample';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION zuntra_load_sample_contacts(TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION zuntra_clear_sample_contacts(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION zuntra_load_sample_contacts(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_clear_sample_contacts(TEXT, TEXT) TO anon, authenticated;

COMMIT;
