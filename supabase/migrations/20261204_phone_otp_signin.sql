-- Mobile number + one-time code sign-in for the web app.
--
-- The web uses the same SMS code as the mobile app: the browser asks Supabase Auth
-- to text a 6-digit code (sent by the shared "Send SMS" auth hook, Fast2SMS), verifies
-- it with Supabase Auth, then swaps that verified phone session for a normal
-- HeyHeyy web session token (p_token) with this function.

alter table public.zuntra_user_accounts add column if not exists phone text;
alter table public.zuntra_user_accounts add column if not exists auth_user_id uuid;

create unique index if not exists zuntra_user_accounts_phone_key
  on public.zuntra_user_accounts (phone) where phone is not null;
create unique index if not exists zuntra_user_accounts_auth_user_key
  on public.zuntra_user_accounts (auth_user_id) where auth_user_id is not null;

create or replace function public.zuntra_signin_with_phone_otp(p_full_name text default null)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid       uuid := auth.uid();
  v_phone     text;
  v_confirmed timestamptz;
  v_acct      zuntra_user_accounts%rowtype;
  v_token     text;
  v_created   boolean := false;
  v_name      text := left(trim(coalesce(p_full_name, '')), 120);
begin
  if v_uid is null then
    return json_build_object('error', 'Verify your mobile number first.');
  end if;

  select u.phone, u.phone_confirmed_at into v_phone, v_confirmed from auth.users u where u.id = v_uid;
  if coalesce(v_phone, '') = '' or v_confirmed is null then
    return json_build_object('error', 'Verify your mobile number first.');
  end if;
  v_phone := '+' || regexp_replace(v_phone, '[^0-9]', '', 'g');

  select * into v_acct
    from zuntra_user_accounts a
   where a.auth_user_id = v_uid or a.phone = v_phone
   order by (a.auth_user_id = v_uid) desc nulls last
   limit 1;

  if not found then
    if v_name = '' then
      return json_build_object('needs_name', true, 'phone', v_phone);
    end if;
    insert into zuntra_user_accounts (email, password_hash, recovery_hash, full_name, phone, auth_user_id)
    values (
      'phone-' || substr(v_phone, 2) || '@phone.heyheyy.me',
      crypt(encode(gen_random_bytes(24), 'hex'), gen_salt('bf', 8)),
      encode(digest(encode(gen_random_bytes(16), 'hex'), 'sha256'), 'hex'),
      v_name,
      v_phone,
      v_uid
    )
    returning * into v_acct;
    v_created := true;
  else
    if v_acct.locked_until is not null and v_acct.locked_until > now() then
      return json_build_object('error', 'Account locked. Try again after 15 minutes.');
    end if;
    update zuntra_user_accounts a
       set auth_user_id = v_uid,
           phone = case
                     when not exists (select 1 from zuntra_user_accounts b where b.phone = v_phone and b.id <> a.id)
                     then v_phone else a.phone
                   end,
           failed_attempts = 0,
           last_login_at = now()
     where a.id = v_acct.id;
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into zuntra_user_sessions (token, user_id)
  values (encode(digest(v_token, 'sha256'), 'hex'), v_acct.id);

  return json_build_object(
    'token',      v_token,
    'id',         v_acct.id,
    'email',      v_acct.email,
    'full_name',  v_acct.full_name,
    'avatar_url', v_acct.avatar_url,
    'created_at', v_acct.created_at,
    'phone',      v_phone,
    'created',    v_created
  );
end;
$$;

revoke all on function public.zuntra_signin_with_phone_otp(text) from public;
revoke all on function public.zuntra_signin_with_phone_otp(text) from anon;
grant execute on function public.zuntra_signin_with_phone_otp(text) to authenticated;
