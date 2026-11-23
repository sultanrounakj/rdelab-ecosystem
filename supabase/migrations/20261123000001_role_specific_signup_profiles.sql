alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('student', 'genz', 'client', 'vendor', 'admin', 'super_admin'));

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check (
    id = (select auth.uid())
    and role in ('student', 'genz', 'client', 'vendor')
  );

create table if not exists public.client_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (length(btrim(phone)) between 5 and 40),
  whatsapp_phone text check (whatsapp_phone is null or length(btrim(whatsapp_phone)) between 5 and 40),
  country text not null check (length(btrim(country)) between 2 and 100),
  state_region text check (state_region is null or length(state_region) <= 120),
  city text not null check (length(btrim(city)) between 1 and 120),
  postal_code text check (postal_code is null or length(postal_code) <= 30),
  address text check (address is null or length(address) <= 500),
  company_name text not null check (length(btrim(company_name)) between 1 and 200),
  job_title text check (job_title is null or length(job_title) <= 120),
  industry text not null check (length(btrim(industry)) between 1 and 120),
  website text check (website is null or length(website) <= 2048),
  company_size text not null check (company_size in ('1', '2-10', '11-50', '51-200', '201-1000', '1000+')),
  project_interest text not null check (length(btrim(project_interest)) between 1 and 1000),
  project_budget text not null check (project_budget in ('Not sure', 'Under $5k', '$5k-$20k', '$20k-$100k', '$100k+')),
  target_timeline text not null check (target_timeline in ('Flexible', 'Within 1 month', '1-3 months', '3-6 months', '6+ months')),
  profile_photo_path text check (
    profile_photo_path is null
    or split_part(profile_photo_path, '/', 1) = user_id::text
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vendor_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (length(btrim(phone)) between 5 and 40),
  whatsapp_phone text check (whatsapp_phone is null or length(btrim(whatsapp_phone)) between 5 and 40),
  country text not null check (length(btrim(country)) between 2 and 100),
  state_region text check (state_region is null or length(state_region) <= 120),
  city text not null check (length(btrim(city)) between 1 and 120),
  postal_code text check (postal_code is null or length(postal_code) <= 30),
  address text check (address is null or length(address) <= 500),
  vendor_type text not null check (vendor_type in ('Independent professional', 'Agency / studio', 'Company')),
  business_name text not null check (length(btrim(business_name)) between 1 and 200),
  industry text not null check (length(btrim(industry)) between 1 and 120),
  services text not null check (length(btrim(services)) between 1 and 1500),
  portfolio_url text check (portfolio_url is null or length(portfolio_url) <= 2048),
  years_experience text check (years_experience is null or years_experience in ('0-1', '2-5', '6-10', '10+')),
  team_size text not null check (team_size in ('Just me', '2-10', '11-50', '51-200', '201+')),
  service_regions text not null check (length(btrim(service_regions)) between 1 and 300),
  working_languages text check (working_languages is null or length(working_languages) <= 300),
  profile_photo_path text check (
    profile_photo_path is null
    or split_part(profile_photo_path, '/', 1) = user_id::text
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.genz_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (length(btrim(phone)) between 5 and 40),
  whatsapp_phone text check (whatsapp_phone is null or length(btrim(whatsapp_phone)) between 5 and 40),
  country text not null check (length(btrim(country)) between 2 and 100),
  state_region text check (state_region is null or length(state_region) <= 120),
  city text not null check (length(btrim(city)) between 1 and 120),
  postal_code text check (postal_code is null or length(postal_code) <= 30),
  address text check (address is null or length(address) <= 500),
  age_range text not null check (age_range in ('13-15', '16-17', '18-24', '25+')),
  interests text not null check (length(btrim(interests)) between 1 and 500),
  learning_goal text check (learning_goal is null or length(learning_goal) <= 1000),
  guardian_name text check (guardian_name is null or length(guardian_name) <= 120),
  guardian_email text check (guardian_email is null or length(guardian_email) <= 254),
  check (
    age_range not in ('13-15', '16-17')
    or (
      nullif(btrim(guardian_name), '') is not null
      and nullif(btrim(guardian_email), '') is not null
    )
  ),
  profile_photo_path text check (
    profile_photo_path is null
    or split_part(profile_photo_path, '/', 1) = user_id::text
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.client_profiles enable row level security;
alter table public.vendor_profiles enable row level security;
alter table public.genz_profiles enable row level security;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['client_profiles', 'vendor_profiles', 'genz_profiles']
  loop
    execute format('drop policy if exists %I on public.%I', table_name || '_read_own_or_admin', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()))',
      table_name || '_read_own_or_admin',
      table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_update_own_or_admin', table_name);
    execute format(
      'create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid()) or (select public.is_admin())) with check (user_id = (select auth.uid()) or (select public.is_admin()))',
      table_name || '_update_own_or_admin',
      table_name
    );
    execute format('grant select, update on public.%I to authenticated', table_name);
  end loop;
end
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
  metadata jsonb;
begin
  metadata := new.raw_user_meta_data;
  requested_role := lower(coalesce(metadata ->> 'role', 'genz'));

  if requested_role not in ('student', 'genz', 'client', 'vendor') then
    requested_role := 'genz';
  end if;

  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    requested_role,
    nullif(btrim(metadata ->> 'full_name'), ''),
    new.email
  )
  on conflict (id) do nothing;

  if requested_role = 'student'
     and nullif(btrim(metadata ->> 'phone'), '') is not null
     and nullif(btrim(metadata ->> 'country'), '') is not null
     and nullif(btrim(metadata ->> 'city'), '') is not null
     and nullif(btrim(metadata ->> 'address'), '') is not null
     and nullif(btrim(metadata ->> 'current_class'), '') is not null then
    insert into public.student_profiles (
      user_id, phone, whatsapp_phone, country, state_region, city, postal_code,
      address, current_class, institution, curriculum, guardian_name, guardian_phone
    )
    values (
      new.id,
      nullif(btrim(metadata ->> 'phone'), ''),
      nullif(btrim(metadata ->> 'whatsapp_phone'), ''),
      nullif(btrim(metadata ->> 'country'), ''),
      nullif(btrim(metadata ->> 'state_region'), ''),
      nullif(btrim(metadata ->> 'city'), ''),
      nullif(btrim(metadata ->> 'postal_code'), ''),
      nullif(btrim(metadata ->> 'address'), ''),
      nullif(btrim(metadata ->> 'current_class'), ''),
      nullif(btrim(metadata ->> 'institution'), ''),
      nullif(btrim(metadata ->> 'curriculum'), ''),
      nullif(btrim(metadata ->> 'guardian_name'), ''),
      nullif(btrim(metadata ->> 'guardian_phone'), '')
    )
    on conflict (user_id) do nothing;
  elsif requested_role = 'client'
     and nullif(btrim(metadata ->> 'phone'), '') is not null
     and nullif(btrim(metadata ->> 'country'), '') is not null
     and nullif(btrim(metadata ->> 'city'), '') is not null
     and nullif(btrim(metadata ->> 'company_name'), '') is not null
     and nullif(btrim(metadata ->> 'industry'), '') is not null
     and nullif(btrim(metadata ->> 'company_size'), '') is not null
     and nullif(btrim(metadata ->> 'project_interest'), '') is not null
     and nullif(btrim(metadata ->> 'project_budget'), '') is not null
     and nullif(btrim(metadata ->> 'target_timeline'), '') is not null then
    insert into public.client_profiles (
      user_id, phone, whatsapp_phone, country, state_region, city, postal_code, address,
      company_name, job_title, industry, website, company_size,
      project_interest, project_budget, target_timeline
    )
    values (
      new.id,
      nullif(btrim(metadata ->> 'phone'), ''),
      nullif(btrim(metadata ->> 'whatsapp_phone'), ''),
      nullif(btrim(metadata ->> 'country'), ''),
      nullif(btrim(metadata ->> 'state_region'), ''),
      nullif(btrim(metadata ->> 'city'), ''),
      nullif(btrim(metadata ->> 'postal_code'), ''),
      nullif(btrim(metadata ->> 'address'), ''),
      nullif(btrim(metadata ->> 'company_name'), ''),
      nullif(btrim(metadata ->> 'job_title'), ''),
      nullif(btrim(metadata ->> 'industry'), ''),
      nullif(btrim(metadata ->> 'website'), ''),
      nullif(btrim(metadata ->> 'company_size'), ''),
      nullif(btrim(metadata ->> 'project_interest'), ''),
      nullif(btrim(metadata ->> 'project_budget'), ''),
      nullif(btrim(metadata ->> 'target_timeline'), '')
    )
    on conflict (user_id) do nothing;
  elsif requested_role = 'vendor'
     and nullif(btrim(metadata ->> 'phone'), '') is not null
     and nullif(btrim(metadata ->> 'country'), '') is not null
     and nullif(btrim(metadata ->> 'city'), '') is not null
     and nullif(btrim(metadata ->> 'vendor_type'), '') is not null
     and nullif(btrim(metadata ->> 'business_name'), '') is not null
     and nullif(btrim(metadata ->> 'industry'), '') is not null
     and nullif(btrim(metadata ->> 'services'), '') is not null
     and nullif(btrim(metadata ->> 'team_size'), '') is not null
     and nullif(btrim(metadata ->> 'service_regions'), '') is not null then
    insert into public.vendor_profiles (
      user_id, phone, whatsapp_phone, country, state_region, city, postal_code, address,
      vendor_type, business_name, industry, services, portfolio_url,
      years_experience, team_size, service_regions, working_languages
    )
    values (
      new.id,
      nullif(btrim(metadata ->> 'phone'), ''),
      nullif(btrim(metadata ->> 'whatsapp_phone'), ''),
      nullif(btrim(metadata ->> 'country'), ''),
      nullif(btrim(metadata ->> 'state_region'), ''),
      nullif(btrim(metadata ->> 'city'), ''),
      nullif(btrim(metadata ->> 'postal_code'), ''),
      nullif(btrim(metadata ->> 'address'), ''),
      nullif(btrim(metadata ->> 'vendor_type'), ''),
      nullif(btrim(metadata ->> 'business_name'), ''),
      nullif(btrim(metadata ->> 'industry'), ''),
      nullif(btrim(metadata ->> 'services'), ''),
      nullif(btrim(metadata ->> 'portfolio_url'), ''),
      nullif(btrim(metadata ->> 'years_experience'), ''),
      nullif(btrim(metadata ->> 'team_size'), ''),
      nullif(btrim(metadata ->> 'service_regions'), ''),
      nullif(btrim(metadata ->> 'working_languages'), '')
    )
    on conflict (user_id) do nothing;
  elsif requested_role = 'genz'
     and nullif(btrim(metadata ->> 'phone'), '') is not null
     and nullif(btrim(metadata ->> 'country'), '') is not null
     and nullif(btrim(metadata ->> 'city'), '') is not null
     and nullif(btrim(metadata ->> 'age_range'), '') is not null
     and nullif(btrim(metadata ->> 'interests'), '') is not null then
    insert into public.genz_profiles (
      user_id, phone, whatsapp_phone, country, state_region, city, postal_code, address,
      age_range, interests, learning_goal, guardian_name, guardian_email
    )
    values (
      new.id,
      nullif(btrim(metadata ->> 'phone'), ''),
      nullif(btrim(metadata ->> 'whatsapp_phone'), ''),
      nullif(btrim(metadata ->> 'country'), ''),
      nullif(btrim(metadata ->> 'state_region'), ''),
      nullif(btrim(metadata ->> 'city'), ''),
      nullif(btrim(metadata ->> 'postal_code'), ''),
      nullif(btrim(metadata ->> 'address'), ''),
      nullif(btrim(metadata ->> 'age_range'), ''),
      nullif(btrim(metadata ->> 'interests'), ''),
      nullif(btrim(metadata ->> 'learning_goal'), ''),
      nullif(btrim(metadata ->> 'guardian_name'), ''),
      nullif(btrim(metadata ->> 'guardian_email'), '')
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'account-photos',
  'account-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists account_photos_read_own_or_admin on storage.objects;
create policy account_photos_read_own_or_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'account-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );

drop policy if exists account_photos_insert_own on storage.objects;
create policy account_photos_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'account-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists account_photos_update_own on storage.objects;
create policy account_photos_update_own
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'account-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'account-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists account_photos_delete_own on storage.objects;
create policy account_photos_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'account-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

notify pgrst, 'reload schema';
