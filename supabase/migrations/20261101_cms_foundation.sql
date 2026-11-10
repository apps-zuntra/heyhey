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
