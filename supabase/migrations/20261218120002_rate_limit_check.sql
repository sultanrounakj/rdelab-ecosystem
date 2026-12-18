create table if not exists public.rate_limit_buckets (
  key text primary key,
  window_start timestamptz not null,
  count int not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.rate_limit_buckets enable row level security;

revoke all on table public.rate_limit_buckets from anon, authenticated;
grant select, insert, update on table public.rate_limit_buckets to service_role;

do $$
declare
  v_policy_name text;
begin
  for v_policy_name in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'rate_limit_buckets'
  loop
    execute format('drop policy if exists %I on public.rate_limit_buckets', v_policy_name);
  end loop;
end;
$$;

create or replace function public.check_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_count int;
begin
  if p_key is null
    or btrim(p_key) = ''
    or p_limit is null
    or p_limit <= 0
    or p_window_seconds is null
    or p_window_seconds <= 0
  then
    return false;
  end if;

  insert into public.rate_limit_buckets as bucket (key, window_start, count, updated_at)
  values (p_key, v_now, 1, v_now)
  on conflict (key) do update
  set window_start = case
        when bucket.window_start + (p_window_seconds * interval '1 second') <= v_now
          then v_now
        else bucket.window_start
      end,
      count = case
        when bucket.window_start + (p_window_seconds * interval '1 second') <= v_now
          then 1
        else bucket.count + 1
      end,
      updated_at = v_now
  returning bucket.count into v_count;

  return v_count <= p_limit;
end;
$$;

revoke all on function public.check_rate_limit(text, int, int)
  from public, anon, authenticated, service_role;
grant execute on function public.check_rate_limit(text, int, int)
  to anon, authenticated, service_role;
