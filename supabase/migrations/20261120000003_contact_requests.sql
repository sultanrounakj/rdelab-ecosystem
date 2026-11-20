create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  email text not null check (length(btrim(email)) between 3 and 254),
  company text check (company is null or length(company) <= 200),
  budget text not null check (budget in ('1000-5000', '5000-10000', '10000+')),
  message text not null check (length(btrim(message)) between 1 and 5000),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists contact_requests_created_at_idx
  on public.contact_requests (created_at desc);

alter table public.contact_requests enable row level security;

revoke all on table public.contact_requests from anon, authenticated;
grant insert on table public.contact_requests to anon;
grant insert, select, update on table public.contact_requests to authenticated;

drop policy if exists contact_requests_public_insert on public.contact_requests;
create policy contact_requests_public_insert
  on public.contact_requests
  for insert
  to anon, authenticated
  with check (status = 'new');

drop policy if exists contact_requests_admin_read on public.contact_requests;
create policy contact_requests_admin_read
  on public.contact_requests
  for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists contact_requests_admin_update on public.contact_requests;
create policy contact_requests_admin_update
  on public.contact_requests
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

notify pgrst, 'reload schema';
