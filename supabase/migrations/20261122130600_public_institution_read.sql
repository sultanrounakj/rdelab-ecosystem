-- Institution rows are public directory content; only reads are opened to anonymous visitors.
drop policy if exists institutions_admin_read on public.institutions;
drop policy if exists institutions_public_read on public.institutions;
create policy institutions_public_read
  on public.institutions
  for select
  to anon, authenticated
  using (true);

grant select on public.institutions to anon, authenticated;
