create table if not exists public.launchdesk_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  business_name text not null check (length(btrim(business_name)) between 1 and 160),
  phone text not null check (length(btrim(phone)) between 6 and 20),
  city text not null check (length(btrim(city)) between 2 and 80),
  package_interest text not null default 'unsure'
    check (package_interest in ('starter', 'growth', 'pro', 'retainer', 'quickfix', 'unsure')),
  message text check (message is null or length(message) <= 2000),
  source text not null default 'launchdesk_landing',
  status text not null default 'new'
    check (status in ('new', 'contacted', 'won', 'lost')),
  admin_notes text,
  ip_hash text,
  user_agent text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists launchdesk_leads_status_idx
  on public.launchdesk_leads (status);

create index if not exists launchdesk_leads_created_at_idx
  on public.launchdesk_leads (created_at desc);

create index if not exists launchdesk_leads_phone_idx
  on public.launchdesk_leads (phone);

alter table public.launchdesk_leads enable row level security;

revoke all on table public.launchdesk_leads from anon, authenticated;
grant select on table public.launchdesk_leads to authenticated;
grant insert on table public.launchdesk_leads to service_role;

drop policy if exists launchdesk_leads_admin_select on public.launchdesk_leads;
create policy launchdesk_leads_admin_select
  on public.launchdesk_leads
  for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists launchdesk_leads_admin_update on public.launchdesk_leads;
create policy launchdesk_leads_admin_update
  on public.launchdesk_leads
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create or replace function public.launchdesk_leads_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists launchdesk_leads_set_updated_at on public.launchdesk_leads;
create trigger launchdesk_leads_set_updated_at
  before update on public.launchdesk_leads
  for each row
  execute function public.launchdesk_leads_set_updated_at();

create or replace function public.launchdesk_leads_audit_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    insert into public.audit_log (actor_id, action, entity, entity_id, metadata)
    values (
      auth.uid(),
      'launchdesk_lead.status_changed',
      'launchdesk_lead',
      new.id::text,
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists launchdesk_leads_audit_status_change on public.launchdesk_leads;
create trigger launchdesk_leads_audit_status_change
  after update on public.launchdesk_leads
  for each row
  when (old.status is distinct from new.status)
  execute function public.launchdesk_leads_audit_status_change();
