create table if not exists public.website_pages (
  slug text primary key,
  hero_title text not null default '',
  hero_desc text not null default '',
  meta_title text not null default '',
  meta_desc text not null default '',
  meta_keywords text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

alter table public.website_pages enable row level security;

drop policy if exists website_pages_admin_manage on public.website_pages;
create policy website_pages_admin_manage
  on public.website_pages
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.profiles
      where id = (select auth.uid())
        and role in ('admin', 'super_admin')
    )
  )
  with check (
    exists (
      select 1
      from public.profiles
      where id = (select auth.uid())
        and role in ('admin', 'super_admin')
    )
  );

grant select, insert, update on public.website_pages to authenticated;
revoke all on public.website_pages from anon;

do $$
begin
  if exists (
    select 1
    from pg_class
    where oid = to_regclass('public.blogs')
      and relkind in ('r', 'p')
  ) then
    execute 'alter table public.blogs enable row level security';
    execute 'drop policy if exists blogs_public_read on public.blogs';
    execute 'create policy blogs_public_read on public.blogs for select to anon, authenticated using (true)';
    execute 'drop policy if exists blogs_admin_insert on public.blogs';
    execute $policy$
      create policy blogs_admin_insert
        on public.blogs
        for insert
        to authenticated
        with check (
          exists (
            select 1
            from public.profiles
            where id = (select auth.uid())
              and role in ('admin', 'super_admin')
          )
        )
    $policy$;
    execute 'drop policy if exists blogs_admin_insert_guard on public.blogs';
    execute $policy$
      create policy blogs_admin_insert_guard
        on public.blogs
        as restrictive
        for insert
        to authenticated
        with check (
          exists (
            select 1
            from public.profiles
            where id = (select auth.uid())
              and role in ('admin', 'super_admin')
          )
        )
    $policy$;
    execute 'grant select on public.blogs to anon, authenticated';
    execute 'grant insert on public.blogs to authenticated';
  end if;
end
$$;
