drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check (
    id = (select auth.uid())
    and role in ('student', 'genz', 'client')
  );

grant insert on public.profiles to authenticated;
