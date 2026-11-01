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
