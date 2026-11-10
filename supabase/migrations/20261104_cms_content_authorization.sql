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
