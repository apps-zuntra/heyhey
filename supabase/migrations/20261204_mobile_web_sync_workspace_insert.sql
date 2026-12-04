-- A workspace created in the mobile app by someone who already has a linked web account
-- appears on the web straight away (before, it appeared only once it had a card).
-- Workspaces of brand-new sign-ups are not copied here: their web account is made at sign-in.

create or replace function public.heyheyy_tg_mobile_workspace() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if heyheyy_sync_active() then return null; end if;
  perform heyheyy_sync_begin();
  if tg_op = 'DELETE' then
    delete from zuntra_workspaces where id = old.id::text;
  elsif tg_op = 'INSERT' then
    if exists (select 1 from zuntra_user_accounts where auth_user_id = new.owner_id) then
      perform heyheyy_ensure_web_workspace(new.id);
    end if;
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

revoke all on function public.heyheyy_tg_mobile_workspace() from public, anon, authenticated;

drop trigger if exists heyheyy_sync_workspace on public.workspaces;
create trigger heyheyy_sync_workspace after insert or update or delete on public.workspaces
  for each row execute function public.heyheyy_tg_mobile_workspace();
