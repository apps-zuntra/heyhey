BEGIN;

CREATE OR REPLACE FUNCTION public.zuntra_cms_ops_overview(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'owner');
  RETURN jsonb_build_object(
    'customers',(SELECT count(*) FROM public.zuntra_user_accounts),
    'companies',(SELECT count(*) FROM public.zuntra_workspaces),
    'cards',(SELECT count(*) FROM public.zuntra_cards),
    'active_cards',(SELECT count(*) FROM public.zuntra_cards WHERE is_active),
    'contacts',(SELECT count(*) FROM public.zuntra_leads WHERE deleted_at IS NULL),
    'events',(SELECT count(*) FROM public.zuntra_events),
    'registrations',(SELECT count(*) FROM public.zuntra_registrations),
    'paid_accounts',(SELECT count(*) FROM public.zuntra_subscriptions WHERE status IN ('active','trialing','legacy')),
    'inquiries',(SELECT count(*) FROM public.zuntra_contact_requests)
  );
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_ops_list(p_token TEXT,p_resource TEXT,p_query TEXT DEFAULT '',p_limit INT DEFAULT 50,p_offset INT DEFAULT 0)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; q TEXT:=lower(trim(COALESCE(p_query,''))); lim INT:=LEAST(GREATEST(p_limit,1),100); offn INT:=GREATEST(p_offset,0); result JSONB; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'owner');
  CASE p_resource
    WHEN 'customers' THEN SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC),'[]'::jsonb) INTO result FROM (SELECT u.id,u.full_name,u.email,u.avatar_url,u.created_at,u.last_login_at,u.locked_until,(SELECT count(*) FROM public.zuntra_workspaces w WHERE w.zuntra_owner_id=u.id) workspace_count FROM public.zuntra_user_accounts u WHERE q='' OR lower(u.email||' '||u.full_name) LIKE '%'||q||'%' ORDER BY u.created_at DESC LIMIT lim OFFSET offn) x;
    WHEN 'companies' THEN SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC),'[]'::jsonb) INTO result FROM (SELECT w.id,w.name,w.slug,w.purpose,w.plan_tier,w.card_limit,w.created_at,u.email owner_email,(SELECT count(*) FROM public.zuntra_cards c WHERE c.org_id=w.id) card_count,(SELECT count(*) FROM public.zuntra_workspace_members m WHERE m.workspace_id=w.id AND m.status='active') member_count,s.plan subscription_plan,s.status subscription_status FROM public.zuntra_workspaces w JOIN public.zuntra_user_accounts u ON u.id=w.zuntra_owner_id LEFT JOIN public.zuntra_subscriptions s ON s.workspace_id=w.id WHERE q='' OR lower(w.name||' '||u.email) LIKE '%'||q||'%' ORDER BY w.created_at DESC LIMIT lim OFFSET offn) x;
    WHEN 'cards' THEN SELECT COALESCE(jsonb_agg(x ORDER BY x.updated_at DESC),'[]'::jsonb) INTO result FROM (SELECT c.id,c.name,c.slug,c.title,c.is_active,c.template_id,c.updated_at,w.name company FROM public.zuntra_cards c JOIN public.zuntra_workspaces w ON w.id=c.org_id WHERE q='' OR lower(c.name||' '||c.slug||' '||w.name) LIKE '%'||q||'%' ORDER BY c.updated_at DESC LIMIT lim OFFSET offn) x;
    WHEN 'contacts' THEN SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC),'[]'::jsonb) INTO result FROM (SELECT l.id,l.contact_name,l.contact_email,l.contact_company,l.status,l.created_at,c.name card_name,w.name company FROM public.zuntra_leads l JOIN public.zuntra_cards c ON c.id=l.card_id JOIN public.zuntra_workspaces w ON w.id=c.org_id WHERE l.deleted_at IS NULL AND (q='' OR lower(l.contact_name||' '||l.contact_email||' '||l.contact_company) LIKE '%'||q||'%') ORDER BY l.created_at DESC LIMIT lim OFFSET offn) x;
    WHEN 'events' THEN SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC),'[]'::jsonb) INTO result FROM (SELECT e.id,e.title,e.slug,e.venue,e.start_at,e.is_public,e.created_at,w.name company,(SELECT count(*) FROM public.zuntra_registrations r WHERE r.event_id=e.id) registrations FROM public.zuntra_events e JOIN public.zuntra_workspaces w ON w.id=e.org_id WHERE q='' OR lower(e.title||' '||e.slug||' '||w.name) LIKE '%'||q||'%' ORDER BY e.created_at DESC LIMIT lim OFFSET offn) x;
    WHEN 'billing' THEN SELECT COALESCE(jsonb_agg(x ORDER BY x.updated_at DESC),'[]'::jsonb) INTO result FROM (SELECT s.workspace_id,w.name company,u.email owner_email,s.plan,s.status,s.billing_interval,s.current_period_end,s.cancel_at_period_end,s.seat_limit,s.updated_at,(s.stripe_customer_id IS NOT NULL) stripe_configured FROM public.zuntra_subscriptions s JOIN public.zuntra_workspaces w ON w.id=s.workspace_id JOIN public.zuntra_user_accounts u ON u.id=w.zuntra_owner_id WHERE q='' OR lower(w.name||' '||u.email||' '||s.plan||' '||s.status) LIKE '%'||q||'%' ORDER BY s.updated_at DESC LIMIT lim OFFSET offn) x;
    WHEN 'inbox' THEN SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC),'[]'::jsonb) INTO result FROM (SELECT id,name,email,company,subject,message,created_at FROM public.zuntra_contact_requests WHERE q='' OR lower(name||' '||email||' '||company||' '||subject) LIKE '%'||q||'%' ORDER BY created_at DESC LIMIT lim OFFSET offn) x;
    ELSE RAISE EXCEPTION 'Unknown operations resource.';
  END CASE;
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,detail) VALUES(v.user_id,'operations_viewed',jsonb_build_object('resource',p_resource));
  RETURN result;
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_ops_action(p_token TEXT,p_action TEXT,p_id TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; changed BOOLEAN:=false; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'owner');
  CASE p_action
    WHEN 'deactivate_card' THEN UPDATE public.zuntra_cards SET is_active=false,updated_at=now() WHERE id=p_id; changed:=FOUND;
    WHEN 'activate_card' THEN UPDATE public.zuntra_cards SET is_active=true,updated_at=now() WHERE id=p_id; changed:=FOUND;
    WHEN 'hide_event' THEN UPDATE public.zuntra_events SET is_public=false,updated_at=now() WHERE id=p_id; changed:=FOUND;
    WHEN 'show_event' THEN UPDATE public.zuntra_events SET is_public=true,updated_at=now() WHERE id=p_id; changed:=FOUND;
    WHEN 'unlock_account' THEN UPDATE public.zuntra_user_accounts SET failed_attempts=0,locked_until=NULL WHERE id=p_id::uuid; changed:=FOUND;
    ELSE RAISE EXCEPTION 'Unsupported operations action.';
  END CASE;
  IF NOT changed THEN RAISE EXCEPTION 'The target was not found.'; END IF;
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,detail) VALUES(v.user_id,'operations_action',jsonb_build_object('operation',p_action,'target',p_id)); RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.zuntra_cms_ops_overview(TEXT),public.zuntra_cms_ops_list(TEXT,TEXT,TEXT,INT,INT),public.zuntra_cms_ops_action(TEXT,TEXT,TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.zuntra_cms_ops_overview(TEXT),public.zuntra_cms_ops_list(TEXT,TEXT,TEXT,INT,INT),public.zuntra_cms_ops_action(TEXT,TEXT,TEXT) TO anon;
NOTIFY pgrst,'reload schema';
COMMIT;
