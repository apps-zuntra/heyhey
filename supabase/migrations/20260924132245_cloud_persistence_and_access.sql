-- Non-destructive cloud cutover. Legacy tables remain intact for audited recovery.
-- Never run schema.sql / clean_fresh_reset.sql / master_complete_setup_with_seed.sql on live data.
begin;
create schema if not exists zuntra_private;
revoke all on schema zuntra_private from public;
grant usage on schema zuntra_private to anon, authenticated;

create table public.zuntra_workspaces (
  id text primary key default gen_random_uuid()::text,
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null check(length(trim(name)) between 1 and 200),
  slug text not null unique,
  purpose text not null default 'business' check(purpose in ('business','event','product','creator')),
  logo_url text not null default '', website text not null default '',
  primary_color text not null default '#ffd02f', secondary_color text not null default '#4262ff',
  default_bio text not null default '', default_theme text not null default 'ivory',
  plan_tier text not null default 'starter' check(plan_tier in ('starter','pro','enterprise')),
  card_limit integer not null default 10 check(card_limit > 0),
  card_settings jsonb not null default '{"indexable":true,"allowPublicQrDownload":true,"showDirectCall":true,"showWhatsApp":true}',
  created_at timestamptz not null default now()
);
create index zuntra_workspaces_owner on public.zuntra_workspaces(owner_id, created_at);
create table public.zuntra_departments (
  id text primary key default gen_random_uuid()::text,
  organization_id text not null references public.zuntra_workspaces(id) on delete cascade,
  name text not null check(length(trim(name)) between 1 and 200),
  created_at timestamptz not null default now(), unique(id,organization_id)
);
create unique index zuntra_department_name on public.zuntra_departments(organization_id,lower(name));
create table public.zuntra_cards (
  id text primary key default gen_random_uuid()::text,
  organization_id text not null references public.zuntra_workspaces(id) on delete cascade,
  employee_id text not null default gen_random_uuid()::text,
  card_type text not null default 'business' check(card_type in ('business','event_pass','product_showcase','creator')),
  full_name text not null check(length(trim(full_name)) between 1 and 200),
  slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 160),
  profile_photo_url text not null default '', cover_photo_url text not null default '',
  job_title text not null default '', department_id text,
  bio text not null default '', email text not null default '', phone text not null default '',
  linkedin_url text not null default '', website_url text not null default '', whatsapp_number text not null default '', calendar_url text not null default '',
  theme_preference text not null default 'ivory', card_template text not null default 'minimal',
  channel_visibility jsonb not null default '{}', location text not null default '',
  is_active boolean not null default true, event_details jsonb, product_details jsonb, creator_details jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(id,organization_id), unique(organization_id,employee_id),
  foreign key(department_id,organization_id) references public.zuntra_departments(id,organization_id) on delete set null (department_id)
);
create index zuntra_cards_org on public.zuntra_cards(organization_id,created_at,id);
create index zuntra_cards_department on public.zuntra_cards(department_id,organization_id);
create table public.zuntra_events (
  id text primary key default gen_random_uuid()::text,
  organization_id text not null references public.zuntra_workspaces(id) on delete cascade,
  name text not null check(length(trim(name)) between 1 and 200),
  slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  date text not null, venue text not null default '', description text not null default '', banner_url text not null default '',
  expected_attendees integer check(expected_attendees is null or expected_attendees > 0),
  ticket_types jsonb not null default '[]' check(jsonb_typeof(ticket_types) = 'array'),
  created_at timestamptz not null default now(), unique(id,organization_id)
);
create index zuntra_events_org on public.zuntra_events(organization_id,created_at,id);
create table public.zuntra_registrations (
  id text primary key default gen_random_uuid()::text,
  organization_id text not null references public.zuntra_workspaces(id) on delete cascade,
  event_id text not null,
  name text not null check(length(trim(name)) between 1 and 200),
  email text not null check(length(email) between 3 and 320 and position('@' in email) > 1),
  company text not null default '', ticket_type text not null,
  ticket_code text not null unique default ('PASS-' || upper(replace(gen_random_uuid()::text,'-',''))),
  checked_in boolean not null default false, checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key(event_id,organization_id) references public.zuntra_events(id,organization_id) on delete cascade
);
create unique index zuntra_registration_email on public.zuntra_registrations(event_id,lower(email));
create index zuntra_registrations_org on public.zuntra_registrations(organization_id,created_at,id);
create table public.zuntra_leads (
  id text primary key default gen_random_uuid()::text,
  organization_id text not null references public.zuntra_workspaces(id) on delete cascade,
  employee_id text not null, name text not null check(length(trim(name)) between 1 and 200),
  email text not null check(length(email) between 3 and 320 and position('@' in email) > 1),
  phone text not null default '', company text not null default '', note text not null default '',
  card_type text not null default 'business', created_at timestamptz not null default now(),
  foreign key(employee_id,organization_id) references public.zuntra_cards(id,organization_id) on delete cascade
);
create index zuntra_leads_org on public.zuntra_leads(organization_id,created_at,id);
create index zuntra_leads_card on public.zuntra_leads(employee_id,organization_id);
create table public.zuntra_card_events (
  id text primary key default gen_random_uuid()::text,
  organization_id text not null references public.zuntra_workspaces(id) on delete cascade,
  employee_id text not null,
  event_type text not null check(event_type in ('view','qr_scan','save_contact','exchange_contact','share','email_click','phone_click','linkedin_click','website_click','calendar_click','showcase_click')),
  metadata jsonb not null default '{}', created_at timestamptz not null default now(),
  foreign key(employee_id,organization_id) references public.zuntra_cards(id,organization_id) on delete cascade
);
create index zuntra_card_events_org on public.zuntra_card_events(organization_id,created_at,id);
create index zuntra_card_events_card on public.zuntra_card_events(employee_id,organization_id);

alter table public.zuntra_workspaces enable row level security;
create policy owner_select on public.zuntra_workspaces for select to authenticated using(owner_id = (select auth.uid()));
create policy owner_insert on public.zuntra_workspaces for insert to authenticated with check(owner_id = (select auth.uid()) and plan_tier = 'starter' and card_limit = 10);
create policy owner_update on public.zuntra_workspaces for update to authenticated using(owner_id = (select auth.uid())) with check(owner_id = (select auth.uid()));
revoke all on public.zuntra_workspaces from public,anon,authenticated;
grant select,insert on public.zuntra_workspaces to authenticated;
grant update(name,logo_url,website,primary_color,secondary_color,default_bio,default_theme,purpose,card_settings) on public.zuntra_workspaces to authenticated;

alter table public.zuntra_departments enable row level security;
revoke all on public.zuntra_departments from public,anon,authenticated;
grant select,insert,delete on public.zuntra_departments to authenticated;
create policy workspace_owner on public.zuntra_departments for all to authenticated
using (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())))
with check (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())));

alter table public.zuntra_cards enable row level security;
revoke all on public.zuntra_cards from public,anon,authenticated;
grant select,insert,delete on public.zuntra_cards to authenticated;
create policy workspace_owner on public.zuntra_cards for all to authenticated
using (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())))
with check (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())));

alter table public.zuntra_events enable row level security;
revoke all on public.zuntra_events from public,anon,authenticated;
grant select,insert,delete on public.zuntra_events to authenticated;
create policy workspace_owner on public.zuntra_events for all to authenticated
using (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())))
with check (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())));

alter table public.zuntra_registrations enable row level security;
revoke all on public.zuntra_registrations from public,anon,authenticated;
grant select,insert,delete on public.zuntra_registrations to authenticated;
create policy workspace_owner on public.zuntra_registrations for all to authenticated
using (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())))
with check (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())));

alter table public.zuntra_leads enable row level security;
revoke all on public.zuntra_leads from public,anon,authenticated;
grant select,insert,delete on public.zuntra_leads to authenticated;
create policy workspace_owner on public.zuntra_leads for all to authenticated
using (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())))
with check (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())));

alter table public.zuntra_card_events enable row level security;
revoke all on public.zuntra_card_events from public,anon,authenticated;
grant select,insert,delete on public.zuntra_card_events to authenticated;
create policy workspace_owner on public.zuntra_card_events for all to authenticated
using (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())))
with check (organization_id in (select id from public.zuntra_workspaces where owner_id = (select auth.uid())));

grant update(name) on public.zuntra_departments to authenticated;
grant update(employee_id,card_type,full_name,slug,profile_photo_url,cover_photo_url,job_title,department_id,bio,email,phone,linkedin_url,website_url,whatsapp_number,calendar_url,theme_preference,card_template,channel_visibility,location,is_active,event_details,product_details,creator_details,updated_at) on public.zuntra_cards to authenticated;
grant update(name,slug,date,venue,description,banner_url,expected_attendees,ticket_types) on public.zuntra_events to authenticated;
grant update(checked_in,checked_in_at) on public.zuntra_registrations to authenticated;

create function zuntra_private.zuntra_public_card(card_slug text) returns jsonb
language plpgsql security definer set search_path = '' as $fn$
declare c public.zuntra_cards; w public.zuntra_workspaces; card jsonb;
begin
  -- Intentional anonymous read by exact published slug; no table enumeration, owner data, or hidden channels.
  select * into c from public.zuntra_cards where slug = card_slug and is_active;
  if not found then return null; end if;
  select * into w from public.zuntra_workspaces where id = c.organization_id;
  card := to_jsonb(c);
  if c.channel_visibility->>'email' = 'false' then card := card || '{"email":""}'; end if;
  if c.channel_visibility->>'phone' = 'false' or w.card_settings->>'showDirectCall' = 'false' then card := card || '{"phone":""}'; end if;
  if c.channel_visibility->>'linkedin' = 'false' then card := card || '{"linkedin_url":""}'; end if;
  if c.channel_visibility->>'whatsapp' = 'false' or w.card_settings->>'showWhatsApp' = 'false' then
    card := card || '{"whatsapp_number":""}' || jsonb_build_object('channel_visibility', c.channel_visibility || '{"whatsapp":false}');
  end if;
  if c.channel_visibility->>'calendar' = 'false' then card := card || '{"calendar_url":""}'; end if;
  if c.channel_visibility->>'website' = 'false' then card := card || '{"website_url":""}'; end if;
  -- Access credentials belong to private registrations, not to a public profile.
  card := card || jsonb_build_object('event_details', c.event_details - 'ticket_code');
  return jsonb_build_object('employee',card,'company',jsonb_build_object(
    'id',w.id,'company_name',w.name,'logo_url',w.logo_url,'website',w.website,
    'primary_color',w.primary_color,'secondary_color',w.secondary_color,'default_bio',w.default_bio,'default_theme',w.default_theme,'card_settings',w.card_settings));
end;
$fn$;
revoke all on function zuntra_private.zuntra_public_card(text) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_public_card(text) to anon, authenticated;
create function public.zuntra_public_card(card_slug text) returns jsonb
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_public_card(card_slug);
$wrapper$;
revoke all on function public.zuntra_public_card(text) from public, anon, authenticated;
grant execute on function public.zuntra_public_card(text) to anon, authenticated;


create function zuntra_private.zuntra_public_event(event_slug text) returns jsonb
language sql security definer set search_path = '' as $fn$
select to_jsonb(e) from public.zuntra_events e where e.slug = event_slug;
$fn$;
revoke all on function zuntra_private.zuntra_public_event(text) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_public_event(text) to anon, authenticated;
create function public.zuntra_public_event(event_slug text) returns jsonb
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_public_event(event_slug);
$wrapper$;
revoke all on function public.zuntra_public_event(text) from public, anon, authenticated;
grant execute on function public.zuntra_public_event(text) to anon, authenticated;


create function zuntra_private.zuntra_register_event(event_id text, attendee_name text, attendee_email text, attendee_company text, ticket_type text) returns jsonb
language plpgsql security definer set search_path = '' as $fn$
declare e public.zuntra_events; r public.zuntra_registrations;
begin
  select * into e from public.zuntra_events where id = event_id for update;
  if not found then raise exception 'Event not found.'; end if;
  if not exists(select 1 from jsonb_array_elements(e.ticket_types) t where t->>'name' = ticket_type) then raise exception 'Choose a valid ticket type.'; end if;
  if exists(select 1 from public.zuntra_registrations existing where existing.event_id = e.id and lower(existing.email) = lower(trim(attendee_email))) then raise exception 'This email is already registered. Contact the event organizer for your pass.'; end if;
  if e.expected_attendees is not null and (select count(*) from public.zuntra_registrations existing where existing.event_id = e.id) >= e.expected_attendees then raise exception 'This event has reached its registration capacity.'; end if;
  insert into public.zuntra_registrations(organization_id,event_id,name,email,company,ticket_type)
  values(e.organization_id,e.id,trim(attendee_name),lower(trim(attendee_email)),left(coalesce(attendee_company,''),200),ticket_type) returning * into r;
  return to_jsonb(r);
end;
$fn$;
revoke all on function zuntra_private.zuntra_register_event(text, text, text, text, text) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_register_event(text, text, text, text, text) to anon, authenticated;
create function public.zuntra_register_event(event_id text, attendee_name text, attendee_email text, attendee_company text, ticket_type text) returns jsonb
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_register_event(event_id, attendee_name, attendee_email, attendee_company, ticket_type);
$wrapper$;
revoke all on function public.zuntra_register_event(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.zuntra_register_event(text, text, text, text, text) to anon, authenticated;


create function zuntra_private.zuntra_check_in(event_id text, ticket text) returns jsonb
language plpgsql security definer set search_path = '' as $fn$
declare r public.zuntra_registrations;
begin
  if auth.uid() is null or not exists(select 1 from public.zuntra_events e join public.zuntra_workspaces w on w.id = e.organization_id where e.id = event_id and w.owner_id = auth.uid()) then raise exception 'Event access denied.' using errcode='42501'; end if;
  select * into r from public.zuntra_registrations reg where reg.event_id = zuntra_check_in.event_id and (lower(reg.ticket_code) = lower(ticket) or lower(reg.email) = lower(ticket)) for update;
  if not found then return jsonb_build_object('success',false,'message','Invalid ticket code or unregistered email.'); end if;
  if r.checked_in then return jsonb_build_object('success',false,'message','This attendee has already checked in.','reg',to_jsonb(r)); end if;
  update public.zuntra_registrations set checked_in=true,checked_in_at=now() where id=r.id returning * into r;
  return jsonb_build_object('success',true,'message','Checked in: '||r.name,'reg',to_jsonb(r));
end;
$fn$;
revoke all on function zuntra_private.zuntra_check_in(text, text) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_check_in(text, text) to authenticated;
create function public.zuntra_check_in(event_id text, ticket text) returns jsonb
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_check_in(event_id, ticket);
$wrapper$;
revoke all on function public.zuntra_check_in(text, text) from public, anon, authenticated;
grant execute on function public.zuntra_check_in(text, text) to authenticated;


create function zuntra_private.zuntra_toggle_check_in(registration_id text) returns void
language plpgsql security invoker set search_path = '' as $fn$
begin
  if auth.uid() is null then raise exception 'Sign in required.' using errcode='42501'; end if;
  update public.zuntra_registrations r set checked_in=not checked_in, checked_in_at=case when checked_in then null else now() end
  where id=registration_id and organization_id in(select id from public.zuntra_workspaces where owner_id=auth.uid());
  if not found then raise exception 'Registration not found or access denied.'; end if;
end;
$fn$;
revoke all on function zuntra_private.zuntra_toggle_check_in(text) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_toggle_check_in(text) to authenticated;
create function public.zuntra_toggle_check_in(registration_id text) returns void
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_toggle_check_in(registration_id);
$wrapper$;
revoke all on function public.zuntra_toggle_check_in(text) from public, anon, authenticated;
grant execute on function public.zuntra_toggle_check_in(text) to authenticated;


create function zuntra_private.zuntra_log_card_event(card_id text, event_type text, event_metadata jsonb) returns void
language plpgsql security definer set search_path = '' as $fn$
begin
  if octet_length(event_metadata::text) > 4096 then raise exception 'Event metadata is too large.'; end if;
  insert into public.zuntra_card_events(organization_id,employee_id,event_type,metadata)
  select organization_id,id,event_type,coalesce(event_metadata,'{}') from public.zuntra_cards where id=card_id and is_active;
end;
$fn$;
revoke all on function zuntra_private.zuntra_log_card_event(text, text, jsonb) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_log_card_event(text, text, jsonb) to anon, authenticated;
create function public.zuntra_log_card_event(card_id text, event_type text, event_metadata jsonb) returns void
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_log_card_event(card_id, event_type, event_metadata);
$wrapper$;
revoke all on function public.zuntra_log_card_event(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.zuntra_log_card_event(text, text, jsonb) to anon, authenticated;


create function zuntra_private.zuntra_exchange_contact(card_id text, contact_name text, contact_email text, contact_phone text, contact_company text, contact_note text) returns void
language plpgsql security definer set search_path = '' as $fn$
declare c public.zuntra_cards;
begin
  select * into c from public.zuntra_cards where id=card_id and is_active;
  if not found then raise exception 'This card is no longer available.'; end if;
  insert into public.zuntra_leads(organization_id,employee_id,card_type,name,email,phone,company,note)
  values(c.organization_id,c.id,c.card_type,trim(contact_name),lower(trim(contact_email)),left(coalesce(contact_phone,''),100),left(coalesce(contact_company,''),200),left(coalesce(contact_note,''),4000));
  insert into public.zuntra_card_events(organization_id,employee_id,event_type) values(c.organization_id,c.id,'exchange_contact');
end;
$fn$;
revoke all on function zuntra_private.zuntra_exchange_contact(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_exchange_contact(text, text, text, text, text, text) to anon, authenticated;
create function public.zuntra_exchange_contact(card_id text, contact_name text, contact_email text, contact_phone text, contact_company text, contact_note text) returns void
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_exchange_contact(card_id, contact_name, contact_email, contact_phone, contact_company, contact_note);
$wrapper$;
revoke all on function public.zuntra_exchange_contact(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.zuntra_exchange_contact(text, text, text, text, text, text) to anon, authenticated;


create function zuntra_private.zuntra_import_legacy(workspace_id text, backup jsonb) returns void
language plpgsql security invoker set search_path = '' as $fn$
declare item jsonb; row_data jsonb; target_id text; tbl text; key text; defaults jsonb;
begin
  if auth.uid() is null or not exists(select 1 from public.zuntra_workspaces where id=workspace_id and owner_id=auth.uid()) then raise exception 'Workspace access denied.' using errcode='42501'; end if;
  if jsonb_typeof(backup) <> 'object' then raise exception 'Invalid backup format.'; end if;
  -- Each table has its own mapping, preserving all foreign keys while separating devices/workspaces.
  foreach key in array array['departments','employees','events','registrations','leads','card_events'] loop
    if jsonb_typeof(coalesce(backup->key,'[]')) <> 'array' then raise exception 'Invalid backup collection: %',key; end if;
    tbl := case key when 'employees' then 'cards' else key end;
    for item in select value from jsonb_array_elements(coalesce(backup->key,'[]')) loop
      if coalesce(item->>'id','') = '' then raise exception 'A backup record is missing its ID.'; end if;
      target_id := md5(workspace_id || ':' || key || ':' || (item->>'id'));
      if exists(select 1 from public.zuntra_cards where id=target_id and organization_id=workspace_id) and key='employees' then continue; end if;
      defaults := jsonb_build_object('id',target_id,'organization_id',workspace_id,'created_at',now());
      if key='employees' then
        defaults := defaults || '{"employee_id":"","card_type":"business","full_name":"","slug":"","profile_photo_url":"","cover_photo_url":"","job_title":"","department_id":null,"bio":"","email":"","phone":"","linkedin_url":"","website_url":"","whatsapp_number":"","calendar_url":"","theme_preference":"ivory","card_template":"minimal","channel_visibility":{},"location":"","is_active":true}' || jsonb_build_object('updated_at',now());
        item := item || jsonb_build_object('department_id',case when coalesce(item->>'department_id','')='' then null else md5(workspace_id||':departments:'||(item->>'department_id')) end);
      elsif key='events' then defaults := defaults || '{"venue":"","description":"","banner_url":"","ticket_types":[],"expected_attendees":null}';
      elsif key='registrations' then
        defaults := defaults || '{"company":"","checked_in":false,"checked_in_at":null}' || jsonb_build_object('ticket_code','PASS-'||upper(replace(gen_random_uuid()::text,'-','')));
        item := item || jsonb_build_object('event_id',md5(workspace_id||':events:'||(item->>'event_id')));
      elsif key in ('leads','card_events') then
        item := item || jsonb_build_object('employee_id',md5(workspace_id||':employees:'||(item->>'employee_id')));
        if key='leads' then defaults := defaults || '{"phone":"","company":"","note":"","card_type":"business"}' || jsonb_build_object('name',coalesce(item->>'name',item->>'full_name'));
        else defaults := defaults || '{"metadata":{}}'; end if;
      end if;
      row_data := defaults || jsonb_strip_nulls(item) || jsonb_build_object('id',target_id,'organization_id',workspace_id);
      if key='employees' and coalesce(item->>'department_id','')='' then row_data := row_data || '{"department_id":null}'; end if;
      -- No UPDATE on conflict: retries cannot roll back newer edits made from another device.
      execute format('insert into public.%I select (jsonb_populate_record(null::public.%I,$1)).* on conflict(id) do nothing','zuntra_'||tbl,'zuntra_'||tbl) using row_data;
    end loop;
  end loop;
end;
$fn$;
revoke all on function zuntra_private.zuntra_import_legacy(text, jsonb) from public, anon, authenticated;
grant execute on function zuntra_private.zuntra_import_legacy(text, jsonb) to authenticated;
create function public.zuntra_import_legacy(workspace_id text, backup jsonb) returns void
language sql security invoker set search_path = '' as $wrapper$
select zuntra_private.zuntra_import_legacy(workspace_id, backup);
$wrapper$;
revoke all on function public.zuntra_import_legacy(text, jsonb) from public, anon, authenticated;
grant execute on function public.zuntra_import_legacy(text, jsonb) to authenticated;

-- Quarantine insecure legacy endpoints without deleting any data. Legacy accounts are not Auth users.
do $lockdown$
declare t text;
begin
  foreach t in array array['user_accounts','profiles','organizations','workspace_members','employees','departments','company_settings','event_items','event_registrations','leads','card_events'] loop
    if to_regclass('public.'||t) is not null then
      execute format('revoke all on public.%I from public,anon,authenticated',t);
      execute format('alter table public.%I enable row level security',t);
    end if;
  end loop;
end;
$lockdown$;
grant all on public.zuntra_workspaces,public.zuntra_departments,public.zuntra_cards,public.zuntra_events,public.zuntra_registrations,public.zuntra_leads,public.zuntra_card_events to service_role;
notify pgrst,'reload schema';
commit;
