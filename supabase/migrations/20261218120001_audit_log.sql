create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_at_idx
  on public.audit_log (created_at desc);

create index if not exists audit_log_entity_entity_id_idx
  on public.audit_log (entity, entity_id);

create index if not exists audit_log_actor_id_idx
  on public.audit_log (actor_id);

alter table public.audit_log enable row level security;

revoke all on table public.audit_log from anon, authenticated;
grant select on table public.audit_log to authenticated;
grant select, insert on table public.audit_log to service_role;

drop policy if exists audit_log_admin_select on public.audit_log;
create policy audit_log_admin_select
  on public.audit_log
  for select
  to authenticated
  using ((select public.is_admin()));

create or replace function public.audit_log_prevent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only';
  return old;
end;
$$;

drop trigger if exists audit_log_prevent_mutation on public.audit_log;
create trigger audit_log_prevent_mutation
  before update or delete on public.audit_log
  for each row
  execute function public.audit_log_prevent_mutation();
