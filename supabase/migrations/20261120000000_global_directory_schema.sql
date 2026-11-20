-- Rdelab core schema, row-level security, signup profile trigger, and directory seed data.
-- Run in the Supabase SQL Editor or apply as a migration.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'genz'
    check (role in ('student', 'genz', 'client', 'admin')),
  full_name text,
  email text,
  avatar_url text,
  country_code text,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  status text not null default 'planning',
  progress integer not null default 0 check (progress between 0 and 100),
  budget numeric(14, 2) not null default 0 check (budget >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  email text not null,
  source text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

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

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  company text not null,
  location text not null,
  country_code text,
  description text not null,
  created_at timestamptz not null default now(),
  constraint jobs_title_company_unique unique (title, company)
);

-- Existing jobs tables may use company_name instead of company.
alter table public.jobs
  add column if not exists company text;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'jobs'
      and column_name = 'company_name'
  ) then
    execute $backfill$
      update public.jobs
      set company = company_name
      where nullif(btrim(company), '') is null
        and company_name is not null
    $backfill$;
  end if;
end
$$;

create table if not exists public.scholarships (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  provider text not null,
  amount text not null,
  country_code text,
  deadline date not null,
  created_at timestamptz not null default now(),
  constraint scholarships_title_provider_unique unique (title, provider)
);

alter table public.scholarships
  add column if not exists amount text;

create table if not exists public.verticals (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text not null,
  description text not null,
  country_code text not null default 'ALL',
  created_at timestamptz not null default now()
);

create index if not exists projects_client_id_idx on public.projects (client_id);
create index if not exists leads_client_id_idx on public.leads (client_id);
create index if not exists jobs_country_code_idx on public.jobs (country_code);
create index if not exists scholarships_country_code_idx on public.scholarships (country_code);
create index if not exists verticals_country_code_idx on public.verticals (country_code);

-- These SECURITY DEFINER helpers avoid recursive RLS checks when policies inspect profiles.
create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

create or replace function public.is_client()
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
      and role = 'client'
  );
$$;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_client() to authenticated;

-- A user may update their profile details, but cannot promote their own account.
create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and (select auth.uid()) = old.id
     and not (select public.is_admin()) then
    raise exception 'Users cannot change their own account role';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_prevent_self_role_change on public.profiles;
create trigger profiles_prevent_self_role_change
  before update of role on public.profiles
  for each row
  execute function public.prevent_self_role_change();

-- Signup metadata is user-controlled: accept only non-privileged self-service roles.
-- Admin accounts must be assigned through a trusted administrative process.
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.leads enable row level security;
alter table public.contact_requests enable row level security;
alter table public.jobs enable row level security;
alter table public.scholarships enable row level security;
alter table public.verticals enable row level security;

drop policy if exists profiles_read_own_or_admin on public.profiles;
create policy profiles_read_own_or_admin
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists projects_read_client_or_admin on public.projects;
create policy projects_read_client_or_admin
  on public.projects
  for select
  to authenticated
  using (
    (client_id = (select auth.uid()) and (select public.is_client()))
    or (select public.is_admin())
  );

drop policy if exists projects_update_client_or_admin on public.projects;
create policy projects_update_client_or_admin
  on public.projects
  for update
  to authenticated
  using (
    (client_id = (select auth.uid()) and (select public.is_client()))
    or (select public.is_admin())
  )
  with check (
    (client_id = (select auth.uid()) and (select public.is_client()))
    or (select public.is_admin())
  );

drop policy if exists leads_read_client_or_admin on public.leads;
create policy leads_read_client_or_admin
  on public.leads
  for select
  to authenticated
  using (
    (client_id = (select auth.uid()) and (select public.is_client()))
    or (select public.is_admin())
  );

drop policy if exists leads_update_client_or_admin on public.leads;
create policy leads_update_client_or_admin
  on public.leads
  for update
  to authenticated
  using (
    (client_id = (select auth.uid()) and (select public.is_client()))
    or (select public.is_admin())
  )
  with check (
    (client_id = (select auth.uid()) and (select public.is_client()))
    or (select public.is_admin())
  );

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

drop policy if exists jobs_public_read on public.jobs;
create policy jobs_public_read
  on public.jobs
  for select
  to anon, authenticated
  using (true);

drop policy if exists jobs_admin_update on public.jobs;
create policy jobs_admin_update
  on public.jobs
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists scholarships_public_read on public.scholarships;
create policy scholarships_public_read
  on public.scholarships
  for select
  to anon, authenticated
  using (true);

drop policy if exists scholarships_admin_update on public.scholarships;
create policy scholarships_admin_update
  on public.scholarships
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists verticals_public_read on public.verticals;
create policy verticals_public_read
  on public.verticals
  for select
  to anon, authenticated
  using (true);

drop policy if exists verticals_admin_update on public.verticals;
create policy verticals_admin_update
  on public.verticals
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Explicit API grants; RLS policies further limit which rows are visible or editable.
grant usage on schema public to anon, authenticated;
revoke all on table
  public.profiles,
  public.projects,
  public.leads,
  public.contact_requests,
  public.jobs,
  public.scholarships,
  public.verticals
  from anon, authenticated;

grant select, update on public.profiles, public.projects, public.leads to authenticated;
grant insert on public.contact_requests to anon;
grant insert, select, update on public.contact_requests to authenticated;
grant select on public.jobs, public.scholarships, public.verticals to anon, authenticated;
grant update on public.jobs, public.scholarships, public.verticals to authenticated;

insert into public.verticals (name, icon, description, country_code)
values
  ('Education & Careers', 'graduation-cap', 'Discover learning, scholarships, and career pathways wherever you are.', 'ALL'),
  ('Healthcare & Wellness', 'heart-pulse', 'Find trusted care providers, wellness programs, and health resources.', 'ALL'),
  ('Legal & Compliance', 'scale', 'Find legal professionals, draft contracts, and navigate business compliance.', 'ALL'),
  ('Finance & Banking', 'landmark', 'Explore banking, payments, and financial services across markets.', 'ALL'),
  ('Local Services', 'map-pin', 'Connect with nearby providers for home, business, and everyday needs.', 'ALL'),
  ('IT & Software', 'laptop', 'Connect with software teams, cloud platforms, and AI solutions.', 'ALL'),
  ('Real Estate & Property', 'building', 'Explore homes, commercial spaces, and property services worldwide.', 'ALL'),
  ('Automotive & Mobility', 'car', 'Find vehicle sales, maintenance, rentals, and mobility options.', 'ALL'),
  ('E-Commerce & Retail', 'shopping-bag', 'Discover online stores, products, and retail partners in your region.', 'ALL'),
  ('Travel & Hospitality', 'plane', 'Plan stays, experiences, and transport for journeys around the world.', 'ALL'),
  ('Public & Civic Services', 'landmark', 'Access public information, essential services, and civic resources.', 'ALL'),
  ('Media & Community', 'messages-square', 'Connect with local stories, independent creators, and communities.', 'ALL')
on conflict (name) do update
set icon = excluded.icon,
    description = excluded.description,
    country_code = excluded.country_code;

do $$
begin
  -- Keep the demo seed for the simple schema, but preserve existing job-board schemas.
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'jobs'
      and column_name = 'company_name'
  ) then
    insert into public.jobs (title, company, location, country_code, description)
    values
      ('Senior React Developer', 'Tech Collective', 'Remote · Global', 'US', 'Build accessible web products with a distributed product engineering team.'),
      ('Data Analyst', 'Northstar Systems', 'Bengaluru, India', 'IN', 'Turn customer and operations data into clear, actionable insights.'),
      ('AI Platform Engineer', 'Meridian AI', 'Dubai, UAE', 'Develop reliable model integrations and production-grade AI services.')
    on conflict (title, company) do nothing;
  end if;
end
$$;

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conrelid = 'public.scholarships'::regclass
      and conname = 'scholarships_title_provider_unique'
      and contype = 'u'
  ) then
    insert into public.scholarships (title, provider, amount, country_code, deadline)
    values
      ('Global Merit Grant', 'Rdelab Opportunity Network', 'Up to $10,000', null, date '2027-03-31'),
      ('Women in Tech Scholarship', 'Future Skills Foundation', 'Up to $5,000', null, date '2027-02-15'),
      ('NextGen Research Fellowship', 'Open Research Alliance', 'Partial tuition', null, date '2027-04-20')
    on conflict (title, provider) do nothing;
  end if;
end
$$;
