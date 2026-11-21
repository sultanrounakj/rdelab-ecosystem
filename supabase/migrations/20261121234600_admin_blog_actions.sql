do $$
declare
  target_table text;
begin
  foreach target_table in array array['blogs', 'posts'] loop
    if exists (
      select 1
      from pg_class
      where oid = to_regclass(format('public.%I', target_table))
        and relkind in ('r', 'p')
    ) then
      execute format('alter table public.%I enable row level security', target_table);

      execute format(
        'drop policy if exists %I on public.%I',
        target_table || '_admin_update',
        target_table
      );
      execute format(
        'create policy %I on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
        target_table || '_admin_update',
        target_table
      );
      execute format(
        'drop policy if exists %I on public.%I',
        target_table || '_admin_update_guard',
        target_table
      );
      execute format(
        'create policy %I on public.%I as restrictive for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
        target_table || '_admin_update_guard',
        target_table
      );

      execute format(
        'drop policy if exists %I on public.%I',
        target_table || '_admin_delete',
        target_table
      );
      execute format(
        'create policy %I on public.%I for delete to authenticated using ((select public.is_admin()))',
        target_table || '_admin_delete',
        target_table
      );
      execute format(
        'drop policy if exists %I on public.%I',
        target_table || '_admin_delete_guard',
        target_table
      );
      execute format(
        'create policy %I on public.%I as restrictive for delete to authenticated using ((select public.is_admin()))',
        target_table || '_admin_delete_guard',
        target_table
      );

      execute format('grant update, delete on public.%I to authenticated', target_table);
    end if;
  end loop;
end
$$;
