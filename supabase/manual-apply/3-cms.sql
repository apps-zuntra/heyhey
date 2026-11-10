-- Run in Supabase SQL Editor. Run files in numeric order.

-- ===== 20261101_cms_foundation =====
BEGIN;

-- Zuntra CMS is deliberately separate from customer workspace permissions.
CREATE TABLE IF NOT EXISTS public.zuntra_cms_staff (
  user_id UUID PRIMARY KEY REFERENCES public.zuntra_user_accounts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('editor','reviewer','publisher','admin','owner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.zuntra_cms_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('post','page','faq','pricing','navigation','media')),
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  body JSONB NOT NULL DEFAULT '{}'::jsonb,
  seo JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','scheduled','published','archived')),
  featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES public.zuntra_user_accounts(id),
  updated_by UUID NOT NULL REFERENCES public.zuntra_user_accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(type, slug)
);
CREATE INDEX IF NOT EXISTS zuntra_cms_content_status_idx ON public.zuntra_cms_content(type,status,updated_at DESC);
CREATE INDEX IF NOT EXISTS zuntra_cms_content_publish_idx ON public.zuntra_cms_content(published_at DESC) WHERE status='published';

CREATE TABLE IF NOT EXISTS public.zuntra_cms_revisions (
  id BIGSERIAL PRIMARY KEY,
  content_id UUID NOT NULL REFERENCES public.zuntra_cms_content(id) ON DELETE CASCADE,
  snapshot JSONB NOT NULL,
  created_by UUID NOT NULL REFERENCES public.zuntra_user_accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS zuntra_cms_revisions_content_idx ON public.zuntra_cms_revisions(content_id,created_at DESC);

CREATE TABLE IF NOT EXISTS public.zuntra_cms_audit_log (
  id BIGSERIAL PRIMARY KEY,
  actor_id UUID NOT NULL REFERENCES public.zuntra_user_accounts(id),
  action TEXT NOT NULL,
  content_id UUID REFERENCES public.zuntra_cms_content(id) ON DELETE SET NULL,
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS zuntra_cms_audit_actor_idx ON public.zuntra_cms_audit_log(actor_id,created_at DESC);

ALTER TABLE public.zuntra_cms_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zuntra_cms_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zuntra_cms_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zuntra_cms_audit_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.zuntra_cms_staff, public.zuntra_cms_content, public.zuntra_cms_revisions, public.zuntra_cms_audit_log FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.zuntra_cms_revisions_id_seq, public.zuntra_cms_audit_log_id_seq FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.zuntra_cms_require(p_token TEXT, p_minimum TEXT DEFAULT 'editor')
RETURNS TABLE(user_id UUID, role TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE v_user UUID; v_role TEXT; v_rank INT; v_required INT;
BEGIN
  v_user := public.zuntra_session_user_id(p_token);
  IF v_user IS NULL THEN RAISE EXCEPTION 'Your session has expired. Sign in again.'; END IF;
  SELECT s.role INTO v_role FROM public.zuntra_cms_staff s WHERE s.user_id=v_user;
  IF v_role IS NULL THEN RAISE EXCEPTION 'This account does not have CMS access.'; END IF;
  v_rank := CASE v_role WHEN 'owner' THEN 5 WHEN 'admin' THEN 4 WHEN 'publisher' THEN 3 WHEN 'reviewer' THEN 2 ELSE 1 END;
  v_required := CASE p_minimum WHEN 'owner' THEN 5 WHEN 'admin' THEN 4 WHEN 'publisher' THEN 3 WHEN 'reviewer' THEN 2 ELSE 1 END;
  IF v_rank < v_required THEN RAISE EXCEPTION 'Your CMS role cannot perform this action.'; END IF;
  RETURN QUERY SELECT v_user,v_role;
END; $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_me(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE v_access RECORD; v_user public.zuntra_user_accounts%ROWTYPE;
BEGIN
  SELECT * INTO v_access FROM public.zuntra_cms_require(p_token,'editor');
  SELECT * INTO v_user FROM public.zuntra_user_accounts WHERE id=v_access.user_id;
  RETURN jsonb_build_object('id',v_user.id,'email',v_user.email,'full_name',v_user.full_name,'avatar_url',v_user.avatar_url,'role',v_access.role);
END; $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_content_json(p_row public.zuntra_cms_content)
RETURNS JSONB LANGUAGE sql STABLE SET search_path=''
AS $$ SELECT to_jsonb(p_row) || jsonb_build_object('updated_by_name',(SELECT full_name FROM public.zuntra_user_accounts WHERE id=p_row.updated_by)); $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_list_content(p_token TEXT, p_type TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE v_access RECORD;
BEGIN
  SELECT * INTO v_access FROM public.zuntra_cms_require(p_token,'editor');
  RETURN COALESCE((SELECT jsonb_agg(public.zuntra_cms_content_json(c) ORDER BY c.updated_at DESC) FROM public.zuntra_cms_content c WHERE p_type IS NULL OR c.type=p_type),'[]'::jsonb);
END; $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_dashboard(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE v_access RECORD;
BEGIN
  SELECT * INTO v_access FROM public.zuntra_cms_require(p_token,'editor');
  RETURN jsonb_build_object(
    'total',(SELECT count(*) FROM public.zuntra_cms_content WHERE status<>'archived'),
    'drafts',(SELECT count(*) FROM public.zuntra_cms_content WHERE status='draft'),
    'review',(SELECT count(*) FROM public.zuntra_cms_content WHERE status='review'),
    'scheduled',(SELECT count(*) FROM public.zuntra_cms_content WHERE status='scheduled'),
    'published',(SELECT count(*) FROM public.zuntra_cms_content WHERE status='published'),
    'recent',COALESCE((SELECT jsonb_agg(public.zuntra_cms_content_json(x)) FROM (SELECT * FROM public.zuntra_cms_content ORDER BY updated_at DESC LIMIT 5) x),'[]'::jsonb)
  );
END; $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_save_content(p_token TEXT,p_data JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE v_access RECORD; v_existing public.zuntra_cms_content%ROWTYPE; v_saved public.zuntra_cms_content%ROWTYPE; v_id UUID; v_status TEXT;
BEGIN
  SELECT * INTO v_access FROM public.zuntra_cms_require(p_token,'editor');
  v_status := COALESCE(p_data->>'status','draft');
  IF v_status IN ('published','scheduled') THEN PERFORM public.zuntra_cms_require(p_token,'publisher');
  ELSIF v_status='review' THEN PERFORM public.zuntra_cms_require(p_token,'editor'); END IF;
  IF COALESCE(trim(p_data->>'title'),'')='' THEN RAISE EXCEPTION 'Add a title before saving.'; END IF;
  IF COALESCE(trim(p_data->>'slug'),'')='' THEN RAISE EXCEPTION 'Add a URL slug before saving.'; END IF;
  BEGIN v_id := NULLIF(p_data->>'id','')::uuid; EXCEPTION WHEN invalid_text_representation THEN v_id := NULL; END;
  IF v_id IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.zuntra_cms_content WHERE id=v_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Content was not found.'; END IF;
    INSERT INTO public.zuntra_cms_revisions(content_id,snapshot,created_by) VALUES(v_id,to_jsonb(v_existing),v_access.user_id);
    UPDATE public.zuntra_cms_content SET
      type=COALESCE(p_data->>'type',type), title=trim(p_data->>'title'), slug=trim(p_data->>'slug'), excerpt=COALESCE(p_data->>'excerpt',''),
      body=COALESCE(p_data->'body','{}'::jsonb), seo=COALESCE(p_data->'seo','{}'::jsonb), status=v_status,
      featured=COALESCE((p_data->>'featured')::boolean,false), sort_order=COALESCE((p_data->>'sort_order')::int,0),
      scheduled_at=CASE WHEN v_status='scheduled' THEN NULLIF(p_data->>'scheduled_at','')::timestamptz ELSE NULL END,
      published_at=CASE WHEN v_status='published' THEN COALESCE(published_at,now()) ELSE published_at END,
      updated_by=v_access.user_id,updated_at=now() WHERE id=v_id RETURNING * INTO v_saved;
  ELSE
    INSERT INTO public.zuntra_cms_content(type,title,slug,excerpt,body,seo,status,featured,sort_order,scheduled_at,published_at,created_by,updated_by)
    VALUES(p_data->>'type',trim(p_data->>'title'),trim(p_data->>'slug'),COALESCE(p_data->>'excerpt',''),COALESCE(p_data->'body','{}'::jsonb),COALESCE(p_data->'seo','{}'::jsonb),v_status,COALESCE((p_data->>'featured')::boolean,false),COALESCE((p_data->>'sort_order')::int,0),CASE WHEN v_status='scheduled' THEN NULLIF(p_data->>'scheduled_at','')::timestamptz END,CASE WHEN v_status='published' THEN now() END,v_access.user_id,v_access.user_id) RETURNING * INTO v_saved;
  END IF;
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,content_id,detail) VALUES(v_access.user_id,CASE WHEN v_id IS NULL THEN 'created' ELSE 'updated' END,v_saved.id,jsonb_build_object('status',v_saved.status));
  RETURN public.zuntra_cms_content_json(v_saved);
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'That URL slug is already used for this content type.';
END; $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_archive_content(p_token TEXT,p_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE v_access RECORD; v_row public.zuntra_cms_content%ROWTYPE;
BEGIN
  SELECT * INTO v_access FROM public.zuntra_cms_require(p_token,'admin');
  SELECT * INTO v_row FROM public.zuntra_cms_content WHERE id=p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Content was not found.'; END IF;
  INSERT INTO public.zuntra_cms_revisions(content_id,snapshot,created_by) VALUES(p_id,to_jsonb(v_row),v_access.user_id);
  UPDATE public.zuntra_cms_content SET status='archived',updated_by=v_access.user_id,updated_at=now() WHERE id=p_id RETURNING * INTO v_row;
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,content_id) VALUES(v_access.user_id,'archived',p_id);
  RETURN public.zuntra_cms_content_json(v_row);
END; $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_public_content(p_type TEXT DEFAULT NULL,p_slug TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(c)-'created_by'-'updated_by' ORDER BY c.sort_order,c.published_at DESC),'[]'::jsonb)
  FROM public.zuntra_cms_content c WHERE c.status='published' AND (p_type IS NULL OR c.type=p_type) AND (p_slug IS NULL OR c.slug=p_slug);
$$;

REVOKE ALL ON FUNCTION public.zuntra_cms_require(TEXT,TEXT), public.zuntra_cms_me(TEXT), public.zuntra_cms_content_json(public.zuntra_cms_content), public.zuntra_cms_list_content(TEXT,TEXT), public.zuntra_cms_dashboard(TEXT), public.zuntra_cms_save_content(TEXT,JSONB), public.zuntra_cms_archive_content(TEXT,UUID), public.zuntra_cms_public_content(TEXT,TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.zuntra_cms_me(TEXT), public.zuntra_cms_list_content(TEXT,TEXT), public.zuntra_cms_dashboard(TEXT), public.zuntra_cms_save_content(TEXT,JSONB), public.zuntra_cms_archive_content(TEXT,UUID), public.zuntra_cms_public_content(TEXT,TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.zuntra_cms_public_content(TEXT,TEXT) TO authenticated;
GRANT ALL ON public.zuntra_cms_staff,public.zuntra_cms_content,public.zuntra_cms_revisions,public.zuntra_cms_audit_log TO service_role;
GRANT USAGE,SELECT ON SEQUENCE public.zuntra_cms_revisions_id_seq,public.zuntra_cms_audit_log_id_seq TO service_role;

NOTIFY pgrst,'reload schema';
COMMIT;

-- ===== 20261102_cms_operations =====
BEGIN;

DO $$ BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
    VALUES('cms-media','cms-media',true,5242880,ARRAY['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','application/pdf'])
    ON CONFLICT(id) DO UPDATE SET public=true,file_size_limit=5242880,allowed_mime_types=EXCLUDED.allowed_mime_types;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_list_staff(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'admin');
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'full_name',u.full_name,'avatar_url',u.avatar_url,'role',s.role,'created_at',s.created_at,'updated_at',s.updated_at) ORDER BY CASE s.role WHEN 'owner' THEN 1 WHEN 'admin' THEN 2 ELSE 3 END,u.full_name) FROM public.zuntra_cms_staff s JOIN public.zuntra_user_accounts u ON u.id=s.user_id),'[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_save_staff(p_token TEXT,p_email TEXT,p_role TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; target public.zuntra_user_accounts%ROWTYPE; existing TEXT; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'admin');
  IF p_role NOT IN ('editor','reviewer','publisher','admin','owner') THEN RAISE EXCEPTION 'Choose a valid CMS role.'; END IF;
  IF p_role='owner' AND v.role<>'owner' THEN RAISE EXCEPTION 'Only an owner can appoint another owner.'; END IF;
  SELECT * INTO target FROM public.zuntra_user_accounts WHERE lower(email)=lower(trim(p_email));
  IF NOT FOUND THEN RAISE EXCEPTION 'No HeyHeyy account exists for that email.'; END IF;
  SELECT role INTO existing FROM public.zuntra_cms_staff WHERE user_id=target.id;
  IF existing='owner' AND v.role<>'owner' THEN RAISE EXCEPTION 'Only an owner can change an owner.'; END IF;
  INSERT INTO public.zuntra_cms_staff(user_id,role) VALUES(target.id,p_role) ON CONFLICT(user_id) DO UPDATE SET role=EXCLUDED.role,updated_at=now();
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,detail) VALUES(v.user_id,'staff_saved',jsonb_build_object('staff_id',target.id,'role',p_role));
  RETURN jsonb_build_object('id',target.id,'email',target.email,'full_name',target.full_name,'avatar_url',target.avatar_url,'role',p_role);
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_remove_staff(p_token TEXT,p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; target_role TEXT; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'admin');
  IF p_user_id=v.user_id THEN RAISE EXCEPTION 'You cannot remove your own CMS access.'; END IF;
  SELECT role INTO target_role FROM public.zuntra_cms_staff WHERE user_id=p_user_id;
  IF target_role='owner' AND v.role<>'owner' THEN RAISE EXCEPTION 'Only an owner can remove an owner.'; END IF;
  DELETE FROM public.zuntra_cms_staff WHERE user_id=p_user_id;
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,detail) VALUES(v.user_id,'staff_removed',jsonb_build_object('staff_id',p_user_id)); RETURN FOUND;
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_list_revisions(p_token TEXT,p_content_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'editor');
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id',r.id,'content_id',r.content_id,'snapshot',r.snapshot,'created_by_name',u.full_name,'created_at',r.created_at) ORDER BY r.created_at DESC) FROM public.zuntra_cms_revisions r JOIN public.zuntra_user_accounts u ON u.id=r.created_by WHERE r.content_id=p_content_id),'[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_restore_revision(p_token TEXT,p_revision_id BIGINT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; rev public.zuntra_cms_revisions%ROWTYPE; current_row public.zuntra_cms_content%ROWTYPE; saved public.zuntra_cms_content%ROWTYPE; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'publisher'); SELECT * INTO rev FROM public.zuntra_cms_revisions WHERE id=p_revision_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Revision was not found.'; END IF;
  SELECT * INTO current_row FROM public.zuntra_cms_content WHERE id=rev.content_id FOR UPDATE;
  INSERT INTO public.zuntra_cms_revisions(content_id,snapshot,created_by) VALUES(current_row.id,to_jsonb(current_row),v.user_id);
  UPDATE public.zuntra_cms_content SET title=rev.snapshot->>'title',slug=rev.snapshot->>'slug',excerpt=COALESCE(rev.snapshot->>'excerpt',''),body=COALESCE(rev.snapshot->'body','{}'),seo=COALESCE(rev.snapshot->'seo','{}'),status='draft',featured=COALESCE((rev.snapshot->>'featured')::boolean,false),sort_order=COALESCE((rev.snapshot->>'sort_order')::int,0),scheduled_at=NULL,updated_by=v.user_id,updated_at=now() WHERE id=current_row.id RETURNING * INTO saved;
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,content_id,detail) VALUES(v.user_id,'revision_restored',saved.id,jsonb_build_object('revision_id',p_revision_id)); RETURN public.zuntra_cms_content_json(saved);
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_audit(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; BEGIN
  SELECT * INTO v FROM public.zuntra_cms_require(p_token,'admin');
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id',a.id,'action',a.action,'content_id',a.content_id,'detail',a.detail,'actor_name',u.full_name,'actor_email',u.email,'content_title',c.title,'created_at',a.created_at) ORDER BY a.created_at DESC) FROM (SELECT * FROM public.zuntra_cms_audit_log ORDER BY created_at DESC LIMIT 200) a JOIN public.zuntra_user_accounts u ON u.id=a.actor_id LEFT JOIN public.zuntra_cms_content c ON c.id=a.content_id),'[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_preview_content(p_token TEXT,p_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE v RECORD; row public.zuntra_cms_content%ROWTYPE; BEGIN SELECT * INTO v FROM public.zuntra_cms_require(p_token,'editor'); SELECT * INTO row FROM public.zuntra_cms_content WHERE id=p_id; IF NOT FOUND THEN RAISE EXCEPTION 'Content was not found.'; END IF; RETURN to_jsonb(row)-'created_by'-'updated_by'; END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_public_content(p_type TEXT DEFAULT NULL,p_slug TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$ SELECT COALESCE(jsonb_agg(to_jsonb(c)-'created_by'-'updated_by' ORDER BY c.sort_order,COALESCE(c.published_at,c.scheduled_at) DESC),'[]'::jsonb) FROM public.zuntra_cms_content c WHERE (c.status='published' OR (c.status='scheduled' AND c.scheduled_at<=now())) AND (p_type IS NULL OR c.type=p_type) AND (p_slug IS NULL OR c.slug=p_slug); $$;

REVOKE ALL ON FUNCTION public.zuntra_cms_list_staff(TEXT),public.zuntra_cms_save_staff(TEXT,TEXT,TEXT),public.zuntra_cms_remove_staff(TEXT,UUID),public.zuntra_cms_list_revisions(TEXT,UUID),public.zuntra_cms_restore_revision(TEXT,BIGINT),public.zuntra_cms_audit(TEXT),public.zuntra_cms_preview_content(TEXT,UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.zuntra_cms_list_staff(TEXT),public.zuntra_cms_save_staff(TEXT,TEXT,TEXT),public.zuntra_cms_remove_staff(TEXT,UUID),public.zuntra_cms_list_revisions(TEXT,UUID),public.zuntra_cms_restore_revision(TEXT,BIGINT),public.zuntra_cms_audit(TEXT),public.zuntra_cms_preview_content(TEXT,UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.zuntra_cms_me(TEXT) TO service_role;
DO $$ BEGIN IF to_regclass('storage.objects') IS NOT NULL THEN EXECUTE 'GRANT ALL ON storage.objects TO service_role'; END IF; END $$;
NOTIFY pgrst,'reload schema';
COMMIT;

-- ===== 20261103_cms_platform_operations =====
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

-- ===== 20261104_cms_content_authorization =====
BEGIN;

ALTER TABLE public.zuntra_cms_content ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES public.zuntra_user_accounts(id) ON DELETE SET NULL;
ALTER TABLE public.zuntra_cms_content ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.zuntra_user_accounts(id) ON DELETE SET NULL;
ALTER TABLE public.zuntra_cms_content ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE public.zuntra_cms_content DROP CONSTRAINT IF EXISTS zuntra_cms_content_status_check;
ALTER TABLE public.zuntra_cms_content ADD CONSTRAINT zuntra_cms_content_status_check CHECK(status IN ('draft','review','approved','scheduled','published','archived'));
CREATE INDEX IF NOT EXISTS zuntra_cms_content_assignment_idx ON public.zuntra_cms_content(assigned_to,status,updated_at DESC);

CREATE OR REPLACE FUNCTION public.zuntra_cms_content_json(p_row public.zuntra_cms_content)
RETURNS JSONB LANGUAGE sql STABLE SET search_path=''
AS $$ SELECT to_jsonb(p_row) || jsonb_build_object(
  'created_by_name',(SELECT full_name FROM public.zuntra_user_accounts WHERE id=p_row.created_by),
  'updated_by_name',(SELECT full_name FROM public.zuntra_user_accounts WHERE id=p_row.updated_by),
  'assigned_to_name',(SELECT full_name FROM public.zuntra_user_accounts WHERE id=p_row.assigned_to),
  'reviewed_by_name',(SELECT full_name FROM public.zuntra_user_accounts WHERE id=p_row.reviewed_by)
); $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_list_content(p_token TEXT,p_type TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE a RECORD; BEGIN
  SELECT * INTO a FROM public.zuntra_cms_require(p_token,'editor');
  RETURN COALESCE((SELECT jsonb_agg(public.zuntra_cms_content_json(c) ORDER BY c.updated_at DESC) FROM public.zuntra_cms_content c WHERE (p_type IS NULL OR c.type=p_type) AND (a.role<>'editor' OR c.created_by=a.user_id OR c.assigned_to=a.user_id)),'[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_dashboard(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE a RECORD; BEGIN
  SELECT * INTO a FROM public.zuntra_cms_require(p_token,'editor');
  RETURN (SELECT jsonb_build_object(
    'total',count(*) FILTER(WHERE status<>'archived'),'drafts',count(*) FILTER(WHERE status='draft'),
    'review',count(*) FILTER(WHERE status IN ('review','approved')),'scheduled',count(*) FILTER(WHERE status='scheduled'),
    'published',count(*) FILTER(WHERE status='published'),
    'recent',COALESCE((SELECT jsonb_agg(public.zuntra_cms_content_json(r)) FROM (SELECT * FROM public.zuntra_cms_content x WHERE a.role<>'editor' OR x.created_by=a.user_id OR x.assigned_to=a.user_id ORDER BY updated_at DESC LIMIT 5) r),'[]'::jsonb)
  ) FROM public.zuntra_cms_content c WHERE a.role<>'editor' OR c.created_by=a.user_id OR c.assigned_to=a.user_id);
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_save_content(p_token TEXT,p_data JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE a RECORD; old public.zuntra_cms_content%ROWTYPE; saved public.zuntra_cms_content%ROWTYPE; item_id UUID; next_status TEXT; next_assignee UUID;
BEGIN
  SELECT * INTO a FROM public.zuntra_cms_require(p_token,'editor'); next_status:=COALESCE(p_data->>'status','draft');
  IF next_status NOT IN ('draft','review','approved','scheduled','published') THEN RAISE EXCEPTION 'Choose a valid publishing status.'; END IF;
  IF COALESCE(trim(p_data->>'title'),'')='' OR COALESCE(trim(p_data->>'slug'),'')='' THEN RAISE EXCEPTION 'A title and URL slug are required.'; END IF;
  BEGIN item_id:=NULLIF(p_data->>'id','')::uuid; EXCEPTION WHEN invalid_text_representation THEN item_id:=NULL; END;
  BEGIN next_assignee:=NULLIF(p_data->>'assigned_to','')::uuid; EXCEPTION WHEN invalid_text_representation THEN next_assignee:=NULL; END;
  IF a.role NOT IN ('admin','owner') AND next_assignee IS NOT NULL THEN RAISE EXCEPTION 'Only an admin can assign content.'; END IF;
  IF item_id IS NOT NULL THEN
    SELECT * INTO old FROM public.zuntra_cms_content WHERE id=item_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Content was not found.'; END IF;
    IF a.role='editor' AND old.created_by<>a.user_id AND old.assigned_to IS DISTINCT FROM a.user_id THEN RAISE EXCEPTION 'You can edit only content you own or that is assigned to you.'; END IF;
    IF a.role='editor' AND (old.status NOT IN ('draft','review') OR next_status NOT IN ('draft','review')) THEN RAISE EXCEPTION 'Editors can save drafts and submit them for review.'; END IF;
    IF a.role='reviewer' AND next_status NOT IN ('draft','review','approved') THEN RAISE EXCEPTION 'Reviewers can approve content or return it to draft.'; END IF;
    IF a.role='publisher' AND next_status IN ('published','scheduled') AND old.status<>'approved' THEN RAISE EXCEPTION 'Content must be approved before publishing.'; END IF;
    INSERT INTO public.zuntra_cms_revisions(content_id,snapshot,created_by) VALUES(item_id,to_jsonb(old),a.user_id);
    UPDATE public.zuntra_cms_content SET title=trim(p_data->>'title'),slug=trim(p_data->>'slug'),excerpt=COALESCE(p_data->>'excerpt',''),body=COALESCE(p_data->'body','{}'),seo=COALESCE(p_data->'seo','{}'),status=next_status,featured=COALESCE((p_data->>'featured')::boolean,false),sort_order=COALESCE((p_data->>'sort_order')::int,0),assigned_to=CASE WHEN a.role IN ('admin','owner') THEN next_assignee ELSE assigned_to END,reviewed_by=CASE WHEN next_status='approved' THEN a.user_id WHEN next_status='draft' THEN NULL ELSE reviewed_by END,reviewed_at=CASE WHEN next_status='approved' THEN now() WHEN next_status='draft' THEN NULL ELSE reviewed_at END,scheduled_at=CASE WHEN next_status='scheduled' THEN NULLIF(p_data->>'scheduled_at','')::timestamptz ELSE NULL END,published_at=CASE WHEN next_status='published' THEN COALESCE(published_at,now()) ELSE published_at END,updated_by=a.user_id,updated_at=now() WHERE id=item_id RETURNING * INTO saved;
  ELSE
    IF a.role='editor' AND next_status NOT IN ('draft','review') THEN RAISE EXCEPTION 'Editors can create drafts or submit for review.'; END IF;
    IF a.role='reviewer' AND next_status NOT IN ('draft','review','approved') THEN RAISE EXCEPTION 'Reviewers cannot publish content.'; END IF;
    IF a.role='publisher' AND next_status IN ('published','scheduled') THEN RAISE EXCEPTION 'Save and approve new content before publishing it.'; END IF;
    INSERT INTO public.zuntra_cms_content(type,title,slug,excerpt,body,seo,status,featured,sort_order,assigned_to,reviewed_by,reviewed_at,created_by,updated_by)
    VALUES(p_data->>'type',trim(p_data->>'title'),trim(p_data->>'slug'),COALESCE(p_data->>'excerpt',''),COALESCE(p_data->'body','{}'),COALESCE(p_data->'seo','{}'),next_status,COALESCE((p_data->>'featured')::boolean,false),COALESCE((p_data->>'sort_order')::int,0),CASE WHEN a.role IN ('admin','owner') THEN next_assignee END,CASE WHEN next_status='approved' THEN a.user_id END,CASE WHEN next_status='approved' THEN now() END,a.user_id,a.user_id) RETURNING * INTO saved;
  END IF;
  INSERT INTO public.zuntra_cms_audit_log(actor_id,action,content_id,detail) VALUES(a.user_id,CASE WHEN item_id IS NULL THEN 'created' WHEN old.status IS DISTINCT FROM next_status THEN 'status_changed' ELSE 'updated' END,saved.id,jsonb_build_object('from',old.status,'to',next_status,'assigned_to',saved.assigned_to));
  RETURN public.zuntra_cms_content_json(saved);
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'That URL slug is already used for this content type.';
END $$;

CREATE OR REPLACE FUNCTION public.zuntra_cms_list_revisions(p_token TEXT,p_content_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$ DECLARE a RECORD;c public.zuntra_cms_content%ROWTYPE; BEGIN
  SELECT * INTO a FROM public.zuntra_cms_require(p_token,'editor'); SELECT * INTO c FROM public.zuntra_cms_content WHERE id=p_content_id;
  IF NOT FOUND OR (a.role='editor' AND c.created_by<>a.user_id AND c.assigned_to IS DISTINCT FROM a.user_id) THEN RAISE EXCEPTION 'Content access denied.'; END IF;
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id',r.id,'content_id',r.content_id,'snapshot',r.snapshot,'created_by_name',u.full_name,'created_at',r.created_at) ORDER BY r.created_at DESC) FROM public.zuntra_cms_revisions r JOIN public.zuntra_user_accounts u ON u.id=r.created_by WHERE r.content_id=p_content_id),'[]'::jsonb);
END $$;

NOTIFY pgrst,'reload schema';
COMMIT;
