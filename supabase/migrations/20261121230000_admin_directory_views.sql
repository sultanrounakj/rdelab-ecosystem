alter table public.scholarships
  add column if not exists source text,
  add column if not exists status text not null default 'pending';

drop policy if exists scholarships_admin_update on public.scholarships;
create policy scholarships_admin_update
  on public.scholarships
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default '',
  location text not null default '',
  source text not null default 'Manual',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table public.institutions
  add column if not exists type text not null default '',
  add column if not exists location text not null default '',
  add column if not exists source text not null default 'Manual',
  add column if not exists status text not null default 'pending',
  add column if not exists created_at timestamptz not null default now();

alter table public.institutions enable row level security;

drop policy if exists institutions_admin_read on public.institutions;
create policy institutions_admin_read
  on public.institutions
  for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists institutions_admin_insert on public.institutions;
create policy institutions_admin_insert
  on public.institutions
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists institutions_admin_update on public.institutions;
create policy institutions_admin_update
  on public.institutions
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select, insert, update on public.institutions to authenticated;
revoke all on public.institutions from anon;

alter table public.leads
  add column if not exists phone text,
  add column if not exists education text,
  add column if not exists interested_course text;
