-- Keep a private copy of auth email on profiles so admins can identify accounts
-- without exposing the auth.users table through the public API.

alter table public.profiles
  add column if not exists email text;

update public.profiles as profile
set email = auth_user.email
from auth.users as auth_user
where profile.id = auth_user.id
  and profile.email is distinct from auth_user.email;

create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) = old.id
     and not (select public.is_admin()) then
    if new.role is distinct from old.role then
      raise exception 'Users cannot change their own account role';
    end if;

    if new.email is distinct from old.email
       and new.email is distinct from (
         select auth_user.email
         from auth.users as auth_user
         where auth_user.id = old.id
       ) then
      raise exception 'Users cannot change their profile email directly';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_prevent_self_role_change on public.profiles;
create trigger profiles_prevent_self_role_change
  before update of role, email on public.profiles
  for each row
  execute function public.prevent_self_role_change();

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id
    and email is distinct from new.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data ->> 'role', 'genz'));

  if requested_role not in ('student', 'genz', 'client') then
    requested_role := 'genz';
  end if;

  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    requested_role,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    new.email
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

notify pgrst, 'reload schema';
