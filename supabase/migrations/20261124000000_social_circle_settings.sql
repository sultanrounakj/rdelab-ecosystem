create or replace function public.is_genz_social_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'genz'
  );
$$;

revoke all on function public.is_genz_social_member() from public, anon;
grant execute on function public.is_genz_social_member() to authenticated;

create table if not exists public.social_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.social_connections (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('pending', 'accepted')),
  inner_circle boolean not null default false,
  muted_until timestamptz,
  created_at timestamptz not null default now(),
  constraint social_connections_no_self_follow check (follower_id <> followee_id),
  constraint social_connections_pair_unique unique (follower_id, followee_id)
);

create table if not exists public.social_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint social_blocks_no_self_block check (blocker_id <> blocked_id)
);

create index if not exists social_connections_follower_status_idx
  on public.social_connections (follower_id, status);
create index if not exists social_connections_followee_status_idx
  on public.social_connections (followee_id, status);
create index if not exists social_connections_muted_until_idx
  on public.social_connections (follower_id, muted_until)
  where muted_until is not null;
create index if not exists social_blocks_blocked_id_idx
  on public.social_blocks (blocked_id);

alter table public.social_settings enable row level security;
alter table public.social_connections enable row level security;
alter table public.social_blocks enable row level security;

drop policy if exists social_settings_read_own on public.social_settings;
create policy social_settings_read_own
  on public.social_settings
  for select
  to authenticated
  using (user_id = (select auth.uid()) and (select public.is_genz_social_member()));

drop policy if exists social_settings_insert_own on public.social_settings;
create policy social_settings_insert_own
  on public.social_settings
  for insert
  to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_genz_social_member()));

drop policy if exists social_settings_update_own on public.social_settings;
create policy social_settings_update_own
  on public.social_settings
  for update
  to authenticated
  using (user_id = (select auth.uid()) and (select public.is_genz_social_member()))
  with check (user_id = (select auth.uid()) and (select public.is_genz_social_member()));

drop policy if exists social_connections_read_participant on public.social_connections;
create policy social_connections_read_participant
  on public.social_connections
  for select
  to authenticated
  using (
    (follower_id = (select auth.uid()) or followee_id = (select auth.uid()))
    and (select public.is_genz_social_member())
  );

drop policy if exists social_blocks_read_owner on public.social_blocks;
create policy social_blocks_read_owner
  on public.social_blocks
  for select
  to authenticated
  using (blocker_id = (select auth.uid()) and (select public.is_genz_social_member()));

grant select, insert, update on public.social_settings to authenticated;
grant select on public.social_connections, public.social_blocks to authenticated;

create or replace function public.search_social_profiles(search_text text)
returns table (
  user_id uuid,
  display_name text,
  handle text,
  avatar_url text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    coalesce(
      nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(p.full_name), ''),
      'Community member'
    ),
    nullif(trim(both '@' from coalesce(
      u.raw_user_meta_data ->> 'handle',
      u.raw_user_meta_data ->> 'username',
      ''
    )), ''),
    p.avatar_url
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'genz'
    and p.id <> (select auth.uid())
    and (select public.is_genz_social_member())
    and length(btrim(coalesce(search_text, ''))) between 2 and 80
    and (
      strpos(lower(coalesce(p.full_name, '')), lower(btrim(search_text))) > 0
      or strpos(lower(coalesce(u.raw_user_meta_data ->> 'display_name', '')), lower(btrim(search_text))) > 0
      or strpos(lower(coalesce(u.raw_user_meta_data ->> 'handle', u.raw_user_meta_data ->> 'username', '')), lower(btrim(search_text))) > 0
    )
    and not exists (
      select 1 from public.social_blocks b
      where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = (select auth.uid()))
    )
  order by coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(p.full_name), ''),
    'Community member'
  )
  limit 20;
$$;

create or replace function public.list_social_connections()
returns table (
  id uuid,
  follower_id uuid,
  followee_id uuid,
  person_id uuid,
  direction text,
  status text,
  inner_circle boolean,
  muted_until timestamptz,
  is_mutual boolean,
  display_name text,
  handle text,
  avatar_url text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.follower_id,
    c.followee_id,
    person.id,
    case when c.follower_id = (select auth.uid()) then 'outgoing' else 'incoming' end,
    c.status,
    c.inner_circle,
    c.muted_until,
    exists (
      select 1 from public.social_connections reverse_connection
      where reverse_connection.follower_id = c.followee_id
        and reverse_connection.followee_id = c.follower_id
        and reverse_connection.status = 'accepted'
    ),
    coalesce(
      nullif(btrim(person_user.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(person.full_name), ''),
      'Community member'
    ),
    nullif(trim(both '@' from coalesce(
      person_user.raw_user_meta_data ->> 'handle',
      person_user.raw_user_meta_data ->> 'username',
      ''
    )), ''),
    person.avatar_url
  from public.social_connections c
  join public.profiles person
    on person.id = case
      when c.follower_id = (select auth.uid()) then c.followee_id
      else c.follower_id
    end
  join auth.users person_user on person_user.id = person.id
  where (c.follower_id = (select auth.uid()) or c.followee_id = (select auth.uid()))
    and person.role = 'genz'
    and (select public.is_genz_social_member());
$$;

create or replace function public.list_social_blocks()
returns table (
  user_id uuid,
  display_name text,
  handle text,
  avatar_url text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    coalesce(
      nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(p.full_name), ''),
      'Community member'
    ),
    nullif(trim(both '@' from coalesce(
      u.raw_user_meta_data ->> 'handle',
      u.raw_user_meta_data ->> 'username',
      ''
    )), ''),
    p.avatar_url
  from public.social_blocks b
  join public.profiles p on p.id = b.blocked_id
  join auth.users u on u.id = p.id
  where b.blocker_id = (select auth.uid())
    and p.role = 'genz'
    and (select public.is_genz_social_member());
$$;

create or replace function public.follow_social_user(target_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  follow_status text;
  target_is_private boolean := false;
begin
  if (select auth.uid()) is null or not (select public.is_genz_social_member()) then
    raise exception 'A Gen-Z account is required to follow community members';
  end if;
  if target_user_id = (select auth.uid()) then
    raise exception 'You cannot follow your own account';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = target_user_id and role = 'genz'
  ) then
    raise exception 'Community member was not found';
  end if;
  if exists (
    select 1 from public.social_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = target_user_id)
       or (b.blocker_id = target_user_id and b.blocked_id = (select auth.uid()))
  ) then
    raise exception 'This connection is unavailable';
  end if;

  select coalesce(s.settings ->> 'privateAccount' = 'true', false)
    into target_is_private
  from public.social_settings s
  where s.user_id = target_user_id;

  follow_status := case when target_is_private then 'pending' else 'accepted' end;

  insert into public.social_connections (follower_id, followee_id, status)
  values ((select auth.uid()), target_user_id, follow_status)
  on conflict (follower_id, followee_id)
  do update set status = case
    when public.social_connections.status = 'accepted' then 'accepted'
    else excluded.status
  end;

  select c.status into follow_status
  from public.social_connections c
  where c.follower_id = (select auth.uid())
    and c.followee_id = target_user_id;
  return follow_status;
end;
$$;

create or replace function public.unfollow_social_user(target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not (select public.is_genz_social_member()) then
    raise exception 'A Gen-Z account is required to manage community connections';
  end if;
  delete from public.social_connections
  where follower_id = (select auth.uid())
    and followee_id = target_user_id;
  return found;
end;
$$;

create or replace function public.respond_social_follow_request(requester_id uuid, accept_request boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not (select public.is_genz_social_member()) then
    raise exception 'A Gen-Z account is required to manage community requests';
  end if;
  if accept_request then
    update public.social_connections
    set status = 'accepted'
    where follower_id = requester_id
      and followee_id = (select auth.uid())
      and status = 'pending';
    return found;
  end if;
  delete from public.social_connections
  where follower_id = requester_id
    and followee_id = (select auth.uid())
    and status = 'pending';
  return found;
end;
$$;

create or replace function public.set_social_connection_options(
  target_user_id uuid,
  add_to_inner_circle boolean,
  mute_until timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not (select public.is_genz_social_member()) then
    raise exception 'A Gen-Z account is required to manage community connections';
  end if;
  if mute_until is not null and mute_until > now() + interval '30 days' then
    raise exception 'Snooze duration cannot exceed 30 days';
  end if;
  update public.social_connections
  set inner_circle = add_to_inner_circle,
      muted_until = case when mute_until > now() then mute_until else null end
  where follower_id = (select auth.uid())
    and followee_id = target_user_id
    and status = 'accepted';
  return found;
end;
$$;

create or replace function public.block_social_user(target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not (select public.is_genz_social_member()) then
    raise exception 'A Gen-Z account is required to manage blocked accounts';
  end if;
  if target_user_id = (select auth.uid()) or not exists (
    select 1 from public.profiles
    where id = target_user_id and role = 'genz'
  ) then
    raise exception 'Community member was not found';
  end if;
  insert into public.social_blocks (blocker_id, blocked_id)
  values ((select auth.uid()), target_user_id)
  on conflict (blocker_id, blocked_id) do nothing;
  delete from public.social_connections
  where (follower_id = (select auth.uid()) and followee_id = target_user_id)
     or (follower_id = target_user_id and followee_id = (select auth.uid()));
  return true;
end;
$$;

create or replace function public.unblock_social_user(target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not (select public.is_genz_social_member()) then
    raise exception 'A Gen-Z account is required to manage blocked accounts';
  end if;
  delete from public.social_blocks
  where blocker_id = (select auth.uid())
    and blocked_id = target_user_id;
  return found;
end;
$$;

revoke all on function public.search_social_profiles(text) from public, anon;
revoke all on function public.list_social_connections() from public, anon;
revoke all on function public.list_social_blocks() from public, anon;
revoke all on function public.follow_social_user(uuid) from public, anon;
revoke all on function public.unfollow_social_user(uuid) from public, anon;
revoke all on function public.respond_social_follow_request(uuid, boolean) from public, anon;
revoke all on function public.set_social_connection_options(uuid, boolean, timestamptz) from public, anon;
revoke all on function public.block_social_user(uuid) from public, anon;
revoke all on function public.unblock_social_user(uuid) from public, anon;

grant execute on function public.search_social_profiles(text) to authenticated;
grant execute on function public.list_social_connections() to authenticated;
grant execute on function public.list_social_blocks() to authenticated;
grant execute on function public.follow_social_user(uuid) to authenticated;
grant execute on function public.unfollow_social_user(uuid) to authenticated;
grant execute on function public.respond_social_follow_request(uuid, boolean) to authenticated;
grant execute on function public.set_social_connection_options(uuid, boolean, timestamptz) to authenticated;
grant execute on function public.block_social_user(uuid) to authenticated;
grant execute on function public.unblock_social_user(uuid) to authenticated;
