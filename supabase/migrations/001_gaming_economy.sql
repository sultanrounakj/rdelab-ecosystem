begin;

create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text,
  gems_balance bigint not null default 0 check (gems_balance >= 0),
  gems_spent_total bigint not null default 0 check (gems_spent_total >= 0),
  xp_total bigint not null default 0 check (xp_total >= 0),
  rank_tier text not null default 'Novice',
  streak_days integer not null default 0 check (streak_days >= 0),
  last_streak_date date,
  is_pro_pass boolean not null default false,
  pro_expires_at timestamptz,
  adaptive_state jsonb not null default '{}'::jsonb check (jsonb_typeof(adaptive_state) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.campus_wings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  wing_key text not null check (wing_key in (
    'logic-core',
    'cipher-vault',
    'circuit-grid',
    'neural-archive',
    'quantum-observatory',
    'grand-spire'
  )),
  level integer not null default 1 check (level between 1 and 10),
  build_ends_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint campus_wings_user_wing_unique unique (user_id, wing_key)
);

create table if not exists public.game_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  game_slug text not null check (game_slug in (
    'cipher-vault',
    'circuit-lab',
    'memory-matrix',
    'numera-sprint',
    'word-forge',
    'pulse-drift'
  )),
  best_score bigint not null default 0 check (best_score >= 0),
  highest_level integer not null default 0 check (highest_level >= 0),
  last_daily_seed date,
  stats jsonb not null default '{}'::jsonb check (jsonb_typeof(stats) = 'object'),
  updated_at timestamptz not null default now(),
  constraint game_progress_user_game_unique unique (user_id, game_slug)
);

create table if not exists public.gem_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  delta_gems bigint not null check (delta_gems <> 0),
  balance_after bigint not null check (balance_after >= 0),
  reason text not null check (length(reason) between 1 and 80),
  reference_id text not null unique check (length(reference_id) between 1 and 180),
  created_at timestamptz not null default now()
);

create index if not exists campus_wings_user_id_idx on public.campus_wings (user_id);
create index if not exists game_progress_user_id_idx on public.game_progress (user_id);
create index if not exists gem_ledger_user_created_idx on public.gem_ledger (user_id, created_at desc);
create index if not exists gem_ledger_user_reason_created_idx on public.gem_ledger (user_id, reason, created_at desc);

alter table public.player_profiles enable row level security;
alter table public.campus_wings enable row level security;
alter table public.game_progress enable row level security;
alter table public.gem_ledger enable row level security;

drop policy if exists player_profiles_owner_all on public.player_profiles;
create policy player_profiles_owner_all
  on public.player_profiles
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists campus_wings_owner_all on public.campus_wings;
create policy campus_wings_owner_all
  on public.campus_wings
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists game_progress_owner_all on public.game_progress;
create policy game_progress_owner_all
  on public.game_progress
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists gem_ledger_owner_read on public.gem_ledger;
create policy gem_ledger_owner_read
  on public.gem_ledger
  for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.player_profiles, public.campus_wings, public.game_progress, public.gem_ledger
  from anon, authenticated;

grant select on public.player_profiles, public.campus_wings, public.game_progress, public.gem_ledger
  to authenticated;

grant insert (user_id, username, xp_total, rank_tier, streak_days, last_streak_date, adaptive_state, updated_at)
  on public.player_profiles to authenticated;
grant update (user_id, username, xp_total, rank_tier, streak_days, last_streak_date, adaptive_state, updated_at)
  on public.player_profiles to authenticated;

grant insert (user_id, wing_key, level, build_ends_at, updated_at)
  on public.campus_wings to authenticated;
grant update (user_id, wing_key, level, build_ends_at, updated_at)
  on public.campus_wings to authenticated;
grant delete on public.campus_wings to authenticated;

grant insert (user_id, game_slug, best_score, highest_level, last_daily_seed, stats, updated_at)
  on public.game_progress to authenticated;
grant update (user_id, game_slug, best_score, highest_level, last_daily_seed, stats, updated_at)
  on public.game_progress to authenticated;
grant delete on public.game_progress to authenticated;

create or replace function public.prevent_gem_ledger_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'gem_ledger is append-only';
end;
$$;

drop trigger if exists gem_ledger_append_only on public.gem_ledger;
create trigger gem_ledger_append_only
  before update or delete on public.gem_ledger
  for each row execute function public.prevent_gem_ledger_mutation();

create or replace function public.apply_gem_delta(
  p_delta bigint,
  p_reason text,
  p_reference_id text,
  p_user_id uuid default null
)
returns table (
  balance_after bigint,
  gems_spent_total bigint,
  applied boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := auth.uid();
  v_user_id uuid;
  v_jwt_role text := coalesce(auth.jwt() ->> 'role', '');
  v_is_service boolean;
  v_existing_user uuid;
  v_existing_delta bigint;
  v_existing_reason text;
  v_existing_balance bigint;
  v_balance bigint;
  v_spent_total bigint;
  v_daily_game_credits bigint;
  v_today date := (now() at time zone 'utc')::date;
begin
  v_is_service := v_jwt_role = 'service_role';

  if v_is_service then
    v_user_id := coalesce(p_user_id, v_actor_id);
  else
    if v_actor_id is null or (p_user_id is not null and p_user_id <> v_actor_id) then
      raise exception using errcode = '42501', message = 'not_authorized';
    end if;
    v_user_id := v_actor_id;
  end if;

  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  if p_delta = 0 or p_delta < -1000000 or p_delta > 1000000 then
    raise exception using errcode = '22023', message = 'invalid_gem_delta';
  end if;
  if p_reason is null or length(p_reason) not between 1 and 80
      or p_reference_id is null or length(p_reference_id) not between 1 and 180 then
    raise exception using errcode = '22023', message = 'invalid_ledger_entry';
  end if;

  insert into public.player_profiles (user_id)
    values (v_user_id)
    on conflict (user_id) do nothing;

  select gl.user_id, gl.delta_gems, gl.reason, gl.balance_after
    into v_existing_user, v_existing_delta, v_existing_reason, v_existing_balance
    from public.gem_ledger as gl
    where gl.reference_id = p_reference_id;
  if found then
    if v_existing_user = v_user_id and v_existing_delta = p_delta and v_existing_reason = p_reason then
      select pp.gems_spent_total into v_spent_total
        from public.player_profiles as pp where pp.user_id = v_user_id;
      return query select v_existing_balance, v_spent_total, false;
      return;
    end if;
    raise exception using errcode = '23505', message = 'reference_id_conflict';
  end if;

  select pp.gems_balance, pp.gems_spent_total
    into v_balance, v_spent_total
    from public.player_profiles as pp
    where pp.user_id = v_user_id
    for update;

  select gl.user_id, gl.delta_gems, gl.reason, gl.balance_after
    into v_existing_user, v_existing_delta, v_existing_reason, v_existing_balance
    from public.gem_ledger as gl
    where gl.reference_id = p_reference_id;
  if found then
    if v_existing_user = v_user_id and v_existing_delta = p_delta and v_existing_reason = p_reason then
      return query select v_existing_balance, v_spent_total, false;
      return;
    end if;
    raise exception using errcode = '23505', message = 'reference_id_conflict';
  end if;

  if not v_is_service and p_delta > 0 then
    if p_reason = 'welcome_bonus' then
      if p_delta <> 250 or p_reference_id <> ('welcome:' || v_user_id::text) then
        raise exception using errcode = '42501', message = 'invalid_welcome_bonus';
      end if;
    elsif p_reason = 'daily_reward' then
      if p_delta not between 15 and 30
          or p_reference_id <> ('daily_reward:' || to_char(v_today, 'YYYY-MM-DD')) then
        raise exception using errcode = '42501', message = 'invalid_daily_reward';
      end if;
    elsif p_reason = 'game_reward' then
      if p_delta > 100 then
        raise exception using errcode = '42501', message = 'game_reward_limit_exceeded';
      end if;
      select coalesce(sum(gl.delta_gems), 0)
        into v_daily_game_credits
        from public.gem_ledger as gl
        where gl.user_id = v_user_id
          and gl.reason = 'game_reward'
          and gl.delta_gems > 0
          and gl.created_at >= (v_today::timestamp at time zone 'utc')
          and gl.created_at < ((v_today + 1)::timestamp at time zone 'utc');
      if v_daily_game_credits + p_delta > 300 then
        raise exception using errcode = '42501', message = 'daily_game_reward_limit_exceeded';
      end if;
    else
      raise exception using errcode = '42501', message = 'positive_gem_delta_requires_trusted_source';
    end if;
  end if;

  if p_delta < 0 and v_balance < -p_delta then
    raise exception using errcode = 'P0001', message = 'insufficient_gems';
  end if;

  begin
    update public.player_profiles as pp
      set gems_balance = pp.gems_balance + p_delta,
          gems_spent_total = pp.gems_spent_total + greatest(-p_delta, 0),
          updated_at = now()
      where pp.user_id = v_user_id
      returning pp.gems_balance, pp.gems_spent_total into v_balance, v_spent_total;

    insert into public.gem_ledger (user_id, delta_gems, balance_after, reason, reference_id)
      values (v_user_id, p_delta, v_balance, p_reason, p_reference_id);
  exception when unique_violation then
    select gl.user_id, gl.delta_gems, gl.reason, gl.balance_after
      into v_existing_user, v_existing_delta, v_existing_reason, v_existing_balance
      from public.gem_ledger as gl
      where gl.reference_id = p_reference_id;
    if found and v_existing_user = v_user_id and v_existing_delta = p_delta and v_existing_reason = p_reason then
      select pp.gems_spent_total into v_spent_total
        from public.player_profiles as pp where pp.user_id = v_user_id;
      return query select v_existing_balance, v_spent_total, false;
      return;
    end if;
    raise exception using errcode = '23505', message = 'reference_id_conflict';
  end;

  return query select v_balance, v_spent_total, true;
end;
$$;

revoke all on function public.apply_gem_delta(bigint, text, text, uuid) from public, anon;
grant execute on function public.apply_gem_delta(bigint, text, text, uuid) to authenticated, service_role;

commit;
