-- One account, one set of cards on the web and in the mobile app.
--
-- The mobile app (Supabase Auth: profiles / workspaces / workspace_members / cards) and the
-- web app (custom auth: zuntra_user_accounts / zuntra_workspaces / zuntra_workspace_members /
-- zuntra_cards) live in the same database. This migration links them:
--
--   * a mobile user (auth.users.id) is linked to one web account via zuntra_user_accounts.auth_user_id
--     (web phone sign-in already sets it; mobile users get a web account created on demand);
--   * a workspace and a card keep the SAME id on both sides (uuid on mobile, its text form on web);
--   * triggers copy every insert, update and delete of workspaces, members and cards to the other
--     side. A transaction-local flag (heyheyy.sync) stops the copies from echoing back.
--
-- Web accounts that only use email + password have no Supabase Auth user, so their workspaces
-- and cards stay web-only until they sign in with their mobile number.

-- ───────────────────────── helpers ─────────────────────────

create or replace function public.heyheyy_sync_active() returns boolean
language sql volatile set search_path = public as $$
  select coalesce(current_setting('heyheyy.sync', true), '') = 'on'
$$;

create or replace function public.heyheyy_sync_begin() returns void
language sql set search_path = public as $$ select set_config('heyheyy.sync', 'on', true); $$;

create or replace function public.heyheyy_sync_end() returns void
language sql set search_path = public as $$ select set_config('heyheyy.sync', '', true); $$;

create or replace function public.heyheyy_is_uuid(p text) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(p ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', false)
$$;

create or replace function public.heyheyy_mobile_theme(p text) returns text
language sql immutable set search_path = public as $$
  select case
    when p in ('ivory','frost','sunset','obsidian','emerald','indigo') then p
    when p = 'dark' then 'obsidian'
    else 'ivory' end
$$;

-- Mobile layouts → closest web template. The mobile layout is also kept in meta.mobile_template.
create or replace function public.heyheyy_web_template(p text) returns text
language sql immutable set search_path = public as $$
  select case p
    when 'classic' then 'banner' when 'connect' then 'banner' when 'centered' then 'minimal'
    when 'colorblock' then 'signal' when 'vivid' then 'signal' when 'aura' then 'monochrome'
    when 'noir' then 'portrait' when 'poster' then 'portrait' when 'compact' then 'compact'
    else 'minimal' end
$$;

create or replace function public.heyheyy_mobile_template(p_web text, p_hint text) returns text
language sql immutable set search_path = public as $$
  select case
    when p_hint in ('classic','connect','centered','colorblock','aura','vivid','noir','poster','compact')
         and public.heyheyy_web_template(p_hint) = coalesce(p_web, '') then p_hint
    when p_web = 'compact' then 'compact'
    when p_web = 'portrait' then 'noir'
    when p_web = 'monochrome' then 'aura'
    when p_web = 'signal' then 'vivid'
    when p_web = 'minimal' then 'centered'
    else 'classic' end
$$;

-- ───────────────────────── accounts ─────────────────────────

-- The web account for a mobile user, created if needed. Never links by email (web emails are not verified).
create or replace function public.heyheyy_ensure_web_account(p_uid uuid) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id    uuid;
  v_p     profiles%rowtype;
  v_phone text;
  v_email text;
begin
  if p_uid is null then return null; end if;
  select id into v_id from zuntra_user_accounts where auth_user_id = p_uid limit 1;
  if v_id is not null then return v_id; end if;

  select * into v_p from profiles where id = p_uid;
  if not found then return null; end if;

  v_phone := case when coalesce(v_p.phone, '') <> '' then '+' || regexp_replace(v_p.phone, '\D', '', 'g') end;
  if v_phone is not null then
    select id into v_id from zuntra_user_accounts where phone = v_phone and auth_user_id is null limit 1;
    if v_id is not null then
      update zuntra_user_accounts set auth_user_id = p_uid where id = v_id;
      return v_id;
    end if;
  end if;

  v_email := nullif(lower(trim(coalesce(v_p.email, ''))), '');
  if v_email is null or exists (select 1 from zuntra_user_accounts where email = v_email) then
    v_email := case when v_phone is not null then 'phone-' || substr(v_phone, 2) || '@phone.heyheyy.me'
                    else 'user-' || replace(p_uid::text, '-', '') || '@users.heyheyy.me' end;
    if exists (select 1 from zuntra_user_accounts where email = v_email) then
      v_email := 'user-' || replace(p_uid::text, '-', '') || '@users.heyheyy.me';
    end if;
  end if;

  insert into zuntra_user_accounts (email, password_hash, recovery_hash, full_name, avatar_url, phone, auth_user_id)
  values (
    v_email,
    crypt(encode(gen_random_bytes(24), 'hex'), gen_salt('bf', 8)),
    encode(digest(encode(gen_random_bytes(16), 'hex'), 'sha256'), 'hex'),
    coalesce(nullif(trim(v_p.full_name), ''), 'HeyHeyy user'),
    v_p.avatar_url,
    case when v_phone is not null and not exists (select 1 from zuntra_user_accounts where phone = v_phone) then v_phone end,
    p_uid
  )
  returning id into v_id;
  return v_id;
end $$;

-- ───────────────────────── workspaces ─────────────────────────

create or replace function public.heyheyy_ensure_web_workspace(p_ws uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id    text := p_ws::text;
  v_w     workspaces%rowtype;
  v_owner uuid;
  v_slug  text;
  m       record;
  v_acct  uuid;
begin
  if p_ws is null then return null; end if;
  if not exists (select 1 from zuntra_workspaces where id = v_id) then
    select * into v_w from workspaces where id = p_ws;
    if not found then return null; end if;
    v_owner := heyheyy_ensure_web_account(v_w.owner_id);
    if v_owner is null then return null; end if;
    v_slug := coalesce(nullif(trim(both '-' from regexp_replace(lower(v_w.name), '[^a-z0-9]+', '-', 'g')), ''), 'workspace');
    v_slug := left(v_slug, 48) || '-' || left(replace(v_id, '-', ''), 8);
    if exists (select 1 from zuntra_workspaces where slug = v_slug) then v_slug := 'workspace-' || replace(v_id, '-', ''); end if;
    insert into zuntra_workspaces (id, zuntra_owner_id, name, slug, purpose, logo_url, website, primary_color,
                                   default_bio, default_theme, card_settings)
    values (v_id, v_owner, v_w.name, v_slug, 'business', coalesce(v_w.logo_url, ''), coalesce(v_w.website, ''),
            v_w.primary_color, coalesce(v_w.default_bio, ''), v_w.default_theme,
            jsonb_build_object('account_mode', v_w.account_mode));
  end if;

  for m in select user_id, role from workspace_members
            where workspace_id = p_ws and user_id is not null and status = 'active' loop
    v_acct := heyheyy_ensure_web_account(m.user_id);
    if v_acct is not null then
      insert into zuntra_workspace_members (workspace_id, user_id, email, role, status)
      select v_id, v_acct, a.email, m.role, 'active' from zuntra_user_accounts a where a.id = v_acct
      on conflict do nothing;
    end if;
  end loop;
  return v_id;
end $$;

create or replace function public.heyheyy_ensure_mobile_workspace(p_zid text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id  uuid;
  v_z   zuntra_workspaces%rowtype;
  v_uid uuid;
  m     record;
begin
  if not heyheyy_is_uuid(p_zid) then return null; end if;
  v_id := p_zid::uuid;
  if not exists (select 1 from workspaces where id = v_id) then
    select * into v_z from zuntra_workspaces where id = p_zid;
    if not found then return null; end if;
    select auth_user_id into v_uid from zuntra_user_accounts where id = v_z.zuntra_owner_id;
    if v_uid is null or not exists (select 1 from profiles where id = v_uid) then return null; end if;
    insert into workspaces (id, name, account_mode, owner_id, logo_url, website, primary_color, default_theme, default_bio)
    values (v_id,
            left(coalesce(nullif(trim(v_z.name), ''), 'My workspace'), 120),
            case when v_z.card_settings->>'account_mode' = 'company' then 'company' else 'individual' end,
            v_uid, nullif(v_z.logo_url, ''), nullif(v_z.website, ''),
            coalesce(nullif(v_z.primary_color, ''), '#3151FF'),
            heyheyy_mobile_theme(v_z.default_theme), nullif(v_z.default_bio, ''));
  end if;

  for m in select zm.role, a.auth_user_id
             from zuntra_workspace_members zm
             join zuntra_user_accounts a on a.id = zm.user_id
            where zm.workspace_id = p_zid and zm.status = 'active' and a.auth_user_id is not null loop
    insert into workspace_members (workspace_id, user_id, email, phone, role, status)
    select v_id, p.id, nullif(p.email, ''), p.phone, m.role, 'active' from profiles p
     where p.id = m.auth_user_id
       and not exists (select 1 from workspace_members x where x.workspace_id = v_id and x.user_id = p.id)
    on conflict do nothing;
  end loop;
  return v_id;
end $$;

-- ───────────────────────── cards ─────────────────────────

create or replace function public.heyheyy_push_card_to_web(c public.cards, p_keep_slug boolean default false) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org  text;
  v_slug text;
  v_vis  jsonb := coalesce(c.channel_visibility, '{}'::jsonb);
  d      jsonb := coalesce(c.details, '{}'::jsonb);
  v_meta jsonb;
  v_ch   jsonb;
begin
  v_org := heyheyy_ensure_web_workspace(c.workspace_id);
  if v_org is null then return; end if;

  v_slug := c.slug;
  if exists (select 1 from zuntra_cards where slug = v_slug and id <> c.id::text) then
    v_slug := left(c.slug, 56) || '-' || substr(replace(c.id::text, '-', ''), 1, 6);
  end if;

  v_ch := jsonb_build_array(
    jsonb_build_object('type', 'email',    'value', c.email,        'hidden', coalesce((v_vis->>'email')    = 'false', false)),
    jsonb_build_object('type', 'phone',    'value', c.phone,        'hidden', coalesce((v_vis->>'phone')    = 'false', false)),
    jsonb_build_object('type', 'linkedin', 'value', c.linkedin_url, 'hidden', coalesce((v_vis->>'linkedin') = 'false', false)),
    jsonb_build_object('type', 'website',  'value', c.website_url,  'hidden', coalesce((v_vis->>'website')  = 'false', false)),
    jsonb_build_object('type', 'whatsapp', 'value', c.whatsapp,     'hidden', coalesce((v_vis->>'whatsapp') = 'false', false)),
    jsonb_build_object('type', 'calendar', 'value', c.calendar_url, 'hidden', coalesce((v_vis->>'calendar') = 'false', false))
  );

  v_meta := jsonb_build_object(
    'card_type',       c.card_type,
    'company_name',    c.company_name,
    'location',        c.location,
    'accent_color',    c.accent_color,
    'instagram_url',   c.instagram_url,
    'custom_links',    coalesce(c.custom_links, '[]'::jsonb),
    'logo_url',        c.logo_url,
    'event_details',   (select jsonb_object_agg(k, d->k) from unnest(array['event_name','pass_role','ticket_code','event_dates','venue','schedule_url']) k where d ? k),
    'product_details', (select jsonb_object_agg(k, d->k) from unnest(array['item_name','tagline','price_label','highlights','brochure_url','cta_label','cta_url']) k where d ? k),
    'creator_details', (select jsonb_object_agg(k, d->k) from unnest(array['creator_badge','featured_project_title','featured_project_url','portfolio_url','github_url','youtube_url','booking_url']) k where d ? k),
    'mobile_template', c.template,
    'mobile_details',  d,
    'mobile_owner_id', c.owner_id
  );

  insert into zuntra_cards (id, org_id, slug, template_id, is_active, name, title, department, bio,
                            avatar_url, cover_url, theme, channels, meta, created_at, updated_at)
  values (c.id::text, v_org, v_slug, heyheyy_web_template(c.template), c.is_published, c.full_name, c.job_title,
          coalesce((select name from departments where id = c.department_id), ''), c.bio,
          coalesce(c.profile_photo_url, ''), coalesce(c.cover_photo_url, ''), c.theme, v_ch, v_meta,
          c.created_at, c.updated_at)
  on conflict (id) do update set
    org_id = excluded.org_id,
    slug = case when p_keep_slug then zuntra_cards.slug else excluded.slug end,
    template_id = excluded.template_id,
    is_active = excluded.is_active, name = excluded.name, title = excluded.title,
    department = excluded.department, bio = excluded.bio, avatar_url = excluded.avatar_url,
    cover_url = excluded.cover_url, theme = excluded.theme, channels = excluded.channels,
    meta = zuntra_cards.meta || excluded.meta, updated_at = excluded.updated_at;
end $$;

create or replace function public.heyheyy_push_card_to_mobile(z public.zuntra_cards, p_keep_slug boolean default false) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_ws    uuid;
  v_id    uuid;
  v_slug  text;
  m       jsonb := coalesce(z.meta, '{}'::jsonb);
  ch      jsonb := case when jsonb_typeof(z.channels) = 'array' then z.channels else '[]'::jsonb end;
  d       jsonb;
  v_vis   jsonb;
  v_owner uuid;
  v_type  text;
begin
  if not heyheyy_is_uuid(z.id) then return; end if;
  v_ws := heyheyy_ensure_mobile_workspace(z.org_id);
  if v_ws is null then return; end if;
  v_id := z.id::uuid;

  v_slug := regexp_replace(regexp_replace(lower(coalesce(z.slug, '')), '[^a-z0-9-]+', '-', 'g'), '^-+', '');
  v_slug := left(v_slug, 64);
  if v_slug !~ '^[a-z0-9][a-z0-9-]{2,63}$' then v_slug := 'card-' || substr(replace(z.id, '-', ''), 1, 10); end if;
  if exists (select 1 from cards where slug = v_slug and id <> v_id) then
    v_slug := left(v_slug, 56) || '-' || substr(replace(z.id, '-', ''), 1, 6);
  end if;

  select coalesce(jsonb_object_agg(e->>'type', not coalesce((e->>'hidden')::boolean, false)), '{}'::jsonb)
    into v_vis
    from jsonb_array_elements(ch) e
   where e->>'type' in ('email','phone','whatsapp','website','linkedin','calendar');

  d := coalesce(m->'mobile_details', '{}'::jsonb)
       || coalesce(m->'event_details', '{}'::jsonb)
       || coalesce(m->'product_details', '{}'::jsonb)
       || coalesce(m->'creator_details', '{}'::jsonb);
  v_type := case when m->>'card_type' in ('business','event_pass','product_showcase','creator') then m->>'card_type' else 'business' end;

  v_owner := case when heyheyy_is_uuid(m->>'mobile_owner_id') then (m->>'mobile_owner_id')::uuid end;
  if v_owner is null or not exists (select 1 from profiles where id = v_owner) then
    select owner_id into v_owner from workspaces where id = v_ws;
  end if;

  insert into cards (id, workspace_id, owner_id, card_type, slug, full_name, job_title, company_name, bio,
                     email, phone, whatsapp, linkedin_url, website_url, instagram_url, calendar_url, location,
                     profile_photo_url, cover_photo_url, logo_url, template, theme, accent_color,
                     channel_visibility, custom_links, details, is_published, created_at, updated_at)
  values (
    v_id, v_ws, v_owner, v_type, v_slug,
    coalesce(z.name, ''), coalesce(z.title, ''), coalesce(m->>'company_name', ''), coalesce(z.bio, ''),
    coalesce((select e->>'value' from jsonb_array_elements(ch) e where e->>'type' = 'email'    limit 1), ''),
    coalesce((select e->>'value' from jsonb_array_elements(ch) e where e->>'type' = 'phone'    limit 1), ''),
    coalesce((select e->>'value' from jsonb_array_elements(ch) e where e->>'type' = 'whatsapp' limit 1), ''),
    coalesce((select e->>'value' from jsonb_array_elements(ch) e where e->>'type' = 'linkedin' limit 1), ''),
    coalesce((select e->>'value' from jsonb_array_elements(ch) e where e->>'type' = 'website'  limit 1), ''),
    coalesce(m->>'instagram_url', ''),
    coalesce((select e->>'value' from jsonb_array_elements(ch) e where e->>'type' = 'calendar' limit 1), ''),
    coalesce(m->>'location', ''),
    nullif(z.avatar_url, ''), nullif(z.cover_url, ''), nullif(m->>'logo_url', ''),
    heyheyy_mobile_template(z.template_id, m->>'mobile_template'),
    heyheyy_mobile_theme(z.theme),
    nullif(m->>'accent_color', ''),
    v_vis,
    case when jsonb_typeof(m->'custom_links') = 'array' then m->'custom_links' else '[]'::jsonb end,
    d,
    z.is_active, z.created_at, z.updated_at
  )
  on conflict (id) do update set
    workspace_id = excluded.workspace_id, card_type = excluded.card_type,
    slug = case when p_keep_slug then cards.slug else excluded.slug end,
    full_name = excluded.full_name, job_title = excluded.job_title, company_name = excluded.company_name,
    bio = excluded.bio, email = excluded.email, phone = excluded.phone, whatsapp = excluded.whatsapp,
    linkedin_url = excluded.linkedin_url, website_url = excluded.website_url, instagram_url = excluded.instagram_url,
    calendar_url = excluded.calendar_url, location = excluded.location,
    profile_photo_url = excluded.profile_photo_url, cover_photo_url = excluded.cover_photo_url,
    -- The web editor does not know the mobile logo, layout or extra details: keep them unless it set them.
    logo_url = coalesce(excluded.logo_url, cards.logo_url),
    template = case when public.heyheyy_web_template(cards.template) = coalesce(z.template_id, '') then cards.template
                    else excluded.template end,
    theme = excluded.theme,
    accent_color = excluded.accent_color, channel_visibility = cards.channel_visibility || excluded.channel_visibility,
    custom_links = excluded.custom_links, details = cards.details || excluded.details, is_published = excluded.is_published;
end $$;

-- ───────────────────────── triggers ─────────────────────────

create or replace function public.heyheyy_tg_mobile_card() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if heyheyy_sync_active() then return null; end if;
  perform heyheyy_sync_begin();
  if tg_op = 'DELETE' then
    delete from zuntra_cards where id = old.id::text;
  else
    perform heyheyy_push_card_to_web(new, tg_op = 'UPDATE' and old.slug = new.slug);
  end if;
  perform heyheyy_sync_end();
  return null;
end $$;

create or replace function public.heyheyy_tg_web_card() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if heyheyy_sync_active() then return null; end if;
  perform heyheyy_sync_begin();
  if tg_op = 'DELETE' then
    if heyheyy_is_uuid(old.id) then delete from cards where id = old.id::uuid; end if;
  else
    perform heyheyy_push_card_to_mobile(new, tg_op = 'UPDATE' and old.slug = new.slug);
  end if;
  perform heyheyy_sync_end();
  return null;
end $$;

create or replace function public.heyheyy_tg_mobile_workspace() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if heyheyy_sync_active() then return null; end if;
  perform heyheyy_sync_begin();
  if tg_op = 'DELETE' then
    delete from zuntra_workspaces where id = old.id::text;
  else
    update zuntra_workspaces set
      name = new.name, logo_url = coalesce(new.logo_url, ''), website = coalesce(new.website, ''),
      primary_color = new.primary_color, default_bio = coalesce(new.default_bio, ''),
      default_theme = new.default_theme,
      card_settings = coalesce(card_settings, '{}'::jsonb) || jsonb_build_object('account_mode', new.account_mode)
    where id = new.id::text;
  end if;
  perform heyheyy_sync_end();
  return null;
end $$;

create or replace function public.heyheyy_tg_web_workspace() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if heyheyy_sync_active() then return null; end if;
  perform heyheyy_sync_begin();
  if tg_op = 'DELETE' then
    if heyheyy_is_uuid(old.id) then delete from workspaces where id = old.id::uuid; end if;
  elsif tg_op = 'INSERT' then
    perform heyheyy_ensure_mobile_workspace(new.id);
  elsif heyheyy_is_uuid(new.id) then
    update workspaces set
      name = left(coalesce(nullif(trim(new.name), ''), name), 120),
      logo_url = nullif(new.logo_url, ''), website = nullif(new.website, ''),
      primary_color = coalesce(nullif(new.primary_color, ''), primary_color),
      default_bio = nullif(new.default_bio, ''), default_theme = heyheyy_mobile_theme(new.default_theme),
      account_mode = case when new.card_settings->>'account_mode' = 'company' then 'company'
                          when new.card_settings->>'account_mode' = 'individual' then 'individual'
                          else account_mode end
    where id = new.id::uuid;
  end if;
  perform heyheyy_sync_end();
  return null;
end $$;

create or replace function public.heyheyy_tg_mobile_member() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare v_acct uuid;
begin
  if heyheyy_sync_active() then return null; end if;
  perform heyheyy_sync_begin();
  if tg_op = 'DELETE' then
    if old.user_id is not null then
      delete from zuntra_workspace_members zm using zuntra_user_accounts a
       where zm.workspace_id = old.workspace_id::text and zm.user_id = a.id and a.auth_user_id = old.user_id;
    end if;
  elsif new.user_id is not null and new.status = 'active'
        and exists (select 1 from zuntra_workspaces where id = new.workspace_id::text) then
    v_acct := heyheyy_ensure_web_account(new.user_id);
    if v_acct is not null then
      insert into zuntra_workspace_members (workspace_id, user_id, email, role, status)
      select new.workspace_id::text, v_acct, a.email, new.role, 'active' from zuntra_user_accounts a where a.id = v_acct
      on conflict do nothing;
      update zuntra_workspace_members set role = new.role, status = 'active'
       where workspace_id = new.workspace_id::text and user_id = v_acct;
    end if;
  end if;
  perform heyheyy_sync_end();
  return null;
end $$;

create or replace function public.heyheyy_tg_web_member() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare v_uid uuid;
begin
  if heyheyy_sync_active() then return null; end if;
  perform heyheyy_sync_begin();
  if tg_op = 'DELETE' then
    if old.user_id is not null and heyheyy_is_uuid(old.workspace_id) then
      select auth_user_id into v_uid from zuntra_user_accounts where id = old.user_id;
      if v_uid is not null then
        delete from workspace_members where workspace_id = old.workspace_id::uuid and user_id = v_uid and role <> 'owner';
      end if;
    end if;
  elsif new.user_id is not null and new.status = 'active' and heyheyy_is_uuid(new.workspace_id)
        and exists (select 1 from workspaces where id = new.workspace_id::uuid) then
    select auth_user_id into v_uid from zuntra_user_accounts where id = new.user_id;
    if v_uid is not null then
      insert into workspace_members (workspace_id, user_id, email, phone, role, status)
      select new.workspace_id::uuid, p.id, nullif(p.email, ''), p.phone, new.role, 'active' from profiles p
       where p.id = v_uid
         and not exists (select 1 from workspace_members x where x.workspace_id = new.workspace_id::uuid and x.user_id = p.id)
      on conflict do nothing;
      update workspace_members set role = new.role, status = 'active'
       where workspace_id = new.workspace_id::uuid and user_id = v_uid and role <> 'owner';
    end if;
  end if;
  perform heyheyy_sync_end();
  return null;
end $$;

-- Deleting the mobile account also removes the web account that was made for it.
create or replace function public.heyheyy_tg_profile_deleted() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform heyheyy_sync_begin();
  -- Accounts made for the phone login go with it; an email + password web account is only unlinked.
  delete from zuntra_user_accounts
   where auth_user_id = old.id
     and (email like '%@phone.heyheyy.me' or email like '%@users.heyheyy.me');
  update zuntra_user_accounts set auth_user_id = null where auth_user_id = old.id;
  perform heyheyy_sync_end();
  return null;
end $$;

drop trigger if exists heyheyy_sync_card on public.cards;
create trigger heyheyy_sync_card after insert or update or delete on public.cards
  for each row execute function public.heyheyy_tg_mobile_card();

drop trigger if exists heyheyy_sync_card on public.zuntra_cards;
create trigger heyheyy_sync_card after insert or update or delete on public.zuntra_cards
  for each row execute function public.heyheyy_tg_web_card();

drop trigger if exists heyheyy_sync_workspace on public.workspaces;
create trigger heyheyy_sync_workspace after update or delete on public.workspaces
  for each row execute function public.heyheyy_tg_mobile_workspace();

drop trigger if exists heyheyy_sync_workspace on public.zuntra_workspaces;
create trigger heyheyy_sync_workspace after insert or update or delete on public.zuntra_workspaces
  for each row execute function public.heyheyy_tg_web_workspace();

drop trigger if exists heyheyy_sync_member on public.workspace_members;
create trigger heyheyy_sync_member after insert or update or delete on public.workspace_members
  for each row execute function public.heyheyy_tg_mobile_member();

drop trigger if exists heyheyy_sync_member on public.zuntra_workspace_members;
create trigger heyheyy_sync_member after insert or update or delete on public.zuntra_workspace_members
  for each row execute function public.heyheyy_tg_web_member();

drop trigger if exists heyheyy_profile_deleted on public.profiles;
create trigger heyheyy_profile_deleted after delete on public.profiles
  for each row execute function public.heyheyy_tg_profile_deleted();

-- ───────────────────────── per-user sync ─────────────────────────

-- Copies everything a mobile user can see (their workspaces and cards) to the web.
create or replace function public.heyheyy_sync_user(p_uid uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  w record;
  c public.cards;
begin
  if p_uid is null then return; end if;
  perform heyheyy_sync_begin();
  perform heyheyy_ensure_web_account(p_uid);
  for w in select workspace_id from workspace_members where user_id = p_uid and status = 'active' loop
    perform heyheyy_ensure_web_workspace(w.workspace_id);
    for c in select * from cards where workspace_id = w.workspace_id loop
      perform heyheyy_push_card_to_web(c);
    end loop;
  end loop;
  perform heyheyy_sync_end();
end $$;

-- Web phone sign-in: now also links the mobile account and its data, and applies the
-- name / account type chosen on the web to the mobile profile and first workspace.
drop function if exists public.zuntra_signin_with_phone_otp(text);
create or replace function public.zuntra_signin_with_phone_otp(
  p_full_name text default null,
  p_account_mode text default null,
  p_workspace_name text default null,
  p_purpose text default null
) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid       uuid := auth.uid();
  v_phone     text;
  v_confirmed timestamptz;
  v_acct      zuntra_user_accounts%rowtype;
  v_token     text;
  v_new       boolean := false;
  v_name      text := left(trim(coalesce(p_full_name, '')), 120);
  v_mode      text := case when p_account_mode = 'company' then 'company' else 'individual' end;
  v_ws_name   text := left(trim(coalesce(p_workspace_name, '')), 120);
  v_profile   profiles%rowtype;
begin
  if v_uid is null then
    return json_build_object('error', 'Verify your mobile number first.');
  end if;
  select u.phone, u.phone_confirmed_at into v_phone, v_confirmed from auth.users u where u.id = v_uid;
  if coalesce(v_phone, '') = '' or v_confirmed is null then
    return json_build_object('error', 'Verify your mobile number first.');
  end if;
  v_phone := '+' || regexp_replace(v_phone, '[^0-9]', '', 'g');

  select * into v_acct from zuntra_user_accounts a
   where a.auth_user_id = v_uid or a.phone = v_phone
   order by (a.auth_user_id = v_uid) desc nulls last limit 1;

  if not found then
    select * into v_profile from profiles where id = v_uid;
    -- A mobile user who already has a name does not need to type it again.
    if v_name = '' then v_name := coalesce(nullif(trim(v_profile.full_name), ''), ''); end if;
    if v_name = '' then
      return json_build_object('needs_name', true, 'phone', v_phone);
    end if;
    insert into zuntra_user_accounts (email, password_hash, recovery_hash, full_name, avatar_url, phone, auth_user_id)
    values (
      case when not exists (select 1 from zuntra_user_accounts where email = 'phone-' || substr(v_phone, 2) || '@phone.heyheyy.me')
           then 'phone-' || substr(v_phone, 2) || '@phone.heyheyy.me'
           else 'user-' || replace(v_uid::text, '-', '') || '@users.heyheyy.me' end,
      crypt(encode(gen_random_bytes(24), 'hex'), gen_salt('bf', 8)),
      encode(digest(encode(gen_random_bytes(16), 'hex'), 'sha256'), 'hex'),
      v_name, v_profile.avatar_url, v_phone, v_uid
    )
    returning * into v_acct;
    v_new := true;

    -- New web sign-up: give the mobile profile the same name, and the default mobile workspace
    -- the chosen name and account type (the mobile app then skips its own onboarding).
    update profiles set full_name = v_name where id = v_uid and coalesce(trim(full_name), '') = '';
    update workspaces set
      name = coalesce(nullif(v_ws_name, ''), v_name),
      account_mode = case when p_account_mode is null then account_mode else v_mode end
    where id = (select id from workspaces where owner_id = v_uid order by created_at limit 1)
      and name = 'My workspace';
  else
    if v_acct.locked_until is not null and v_acct.locked_until > now() then
      return json_build_object('error', 'Account locked. Try again after 15 minutes.');
    end if;
    update zuntra_user_accounts a
       set auth_user_id = v_uid,
           phone = case when not exists (select 1 from zuntra_user_accounts b where b.phone = v_phone and b.id <> a.id)
                        then v_phone else a.phone end,
           failed_attempts = 0,
           last_login_at = now()
     where a.id = v_acct.id;
  end if;

  -- Bring the mobile workspaces and cards over (idempotent).
  perform heyheyy_sync_user(v_uid);

  if v_new and p_purpose in ('business','event','product','creator') then
    update zuntra_workspaces set purpose = p_purpose
     where id in (select workspace_id from zuntra_workspace_members where user_id = v_acct.id and role = 'owner');
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into zuntra_user_sessions (token, user_id) values (encode(digest(v_token, 'sha256'), 'hex'), v_acct.id);

  return json_build_object(
    'token',      v_token,
    'id',         v_acct.id,
    'email',      v_acct.email,
    'full_name',  v_acct.full_name,
    'avatar_url', v_acct.avatar_url,
    'created_at', v_acct.created_at,
    'phone',      v_phone,
    -- "created" tells the web to make a first workspace; not needed when the mobile one was linked.
    'created',    v_new and not exists (select 1 from zuntra_workspace_members where user_id = v_acct.id and status = 'active')
  );
end $$;

revoke all on function public.zuntra_signin_with_phone_otp(text, text, text, text) from public;
revoke all on function public.zuntra_signin_with_phone_otp(text, text, text, text) from anon;
grant execute on function public.zuntra_signin_with_phone_otp(text, text, text, text) to authenticated;

-- Internal helpers are not callable from the API.
do $$
declare f text;
begin
  foreach f in array array[
    'heyheyy_ensure_web_account(uuid)', 'heyheyy_ensure_web_workspace(uuid)', 'heyheyy_ensure_mobile_workspace(text)',
    'heyheyy_push_card_to_web(public.cards, boolean)', 'heyheyy_push_card_to_mobile(public.zuntra_cards, boolean)', 'heyheyy_sync_user(uuid)',
    'heyheyy_sync_begin()', 'heyheyy_sync_end()',
    'heyheyy_tg_mobile_card()', 'heyheyy_tg_web_card()', 'heyheyy_tg_mobile_workspace()', 'heyheyy_tg_web_workspace()',
    'heyheyy_tg_mobile_member()', 'heyheyy_tg_web_member()', 'heyheyy_tg_profile_deleted()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- ───────────────────────── backfill ─────────────────────────

-- Copy every existing mobile card (and its workspace, members and owner account) to the web.
do $$
declare c public.cards;
begin
  perform public.heyheyy_sync_begin();
  for c in select * from public.cards loop
    perform public.heyheyy_push_card_to_web(c);
  end loop;
  perform public.heyheyy_sync_end();
end $$;
