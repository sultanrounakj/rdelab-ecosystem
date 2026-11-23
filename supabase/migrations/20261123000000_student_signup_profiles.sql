create table if not exists public.student_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (length(btrim(phone)) between 5 and 40),
  whatsapp_phone text check (whatsapp_phone is null or length(btrim(whatsapp_phone)) between 5 and 40),
  country text not null check (length(btrim(country)) between 2 and 100),
  state_region text check (state_region is null or length(state_region) <= 120),
  city text not null check (length(btrim(city)) between 1 and 120),
  postal_code text check (postal_code is null or length(postal_code) <= 30),
  address text not null check (length(btrim(address)) between 4 and 500),
  current_class text not null check (length(btrim(current_class)) between 1 and 100),
  institution text check (institution is null or length(institution) <= 200),
  curriculum text check (curriculum is null or length(curriculum) <= 120),
  guardian_name text check (guardian_name is null or length(guardian_name) <= 120),
  guardian_phone text check (guardian_phone is null or length(guardian_phone) <= 40),
  profile_photo_path text check (
    profile_photo_path is null
    or split_part(profile_photo_path, '/', 1) = user_id::text
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.student_profiles enable row level security;

drop policy if exists student_profiles_read_own_or_admin on public.student_profiles;
create policy student_profiles_read_own_or_admin
  on public.student_profiles
  for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists student_profiles_update_own_or_admin on public.student_profiles;
create policy student_profiles_update_own_or_admin
  on public.student_profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));

grant select, update on public.student_profiles to authenticated;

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

  if requested_role not in ('student', 'genz', 'client') then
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

  if requested_role = 'student' then
    insert into public.student_profiles (
      user_id,
      phone,
      whatsapp_phone,
      country,
      state_region,
      city,
      postal_code,
      address,
      current_class,
      institution,
      curriculum,
      guardian_name,
      guardian_phone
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
  end if;

  return new;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-photos',
  'student-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists student_photos_read_own_or_admin on storage.objects;
create policy student_photos_read_own_or_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'student-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );

drop policy if exists student_photos_insert_own on storage.objects;
create policy student_photos_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists student_photos_update_own on storage.objects;
create policy student_photos_update_own
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists student_photos_delete_own on storage.objects;
create policy student_photos_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

notify pgrst, 'reload schema';
