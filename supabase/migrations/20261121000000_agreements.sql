create table if not exists public.agreements (
  agreement_id text primary key
    check (agreement_id ~ '^RDL-[A-F0-9]{32}$'),
  access_token_hash text not null
    check (access_token_hash ~ '^[A-F0-9]{64}$'),
  client jsonb not null
    check (jsonb_typeof(client) = 'object'),
  project jsonb not null
    check (jsonb_typeof(project) = 'object'),
  pricing jsonb not null
    check (jsonb_typeof(pricing) = 'object'),
  created_at timestamptz not null default now()
);

do $migration$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.agreements'::regclass
      and conname = 'agreements_client_required_fields_check'
  ) then
    alter table public.agreements
      add constraint agreements_client_required_fields_check check (
        coalesce(
          jsonb_typeof(client->'name') = 'string'
          and length(btrim(client->>'name')) between 1 and 120
          and jsonb_typeof(client->'email') = 'string'
          and (client->>'email') ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
          and jsonb_typeof(client->'company') = 'string'
          and length(client->>'company') <= 160
          and jsonb_typeof(client->'phone') = 'string'
          and length(client->>'phone') <= 40,
          false
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.agreements'::regclass
      and conname = 'agreements_project_required_fields_check'
  ) then
    alter table public.agreements
      add constraint agreements_project_required_fields_check check (
        coalesce(
          jsonb_typeof(project->'title') = 'string'
          and length(btrim(project->>'title')) between 1 and 160
          and jsonb_typeof(project->'packageId') = 'string'
          and jsonb_typeof(project->'packageName') = 'string',
          false
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.agreements'::regclass
      and conname = 'agreements_pricing_check'
  ) then
    alter table public.agreements
      add constraint agreements_pricing_check check (
        coalesce(
          pricing->>'currency' = 'USD'
          and pricing->>'depositPercent' = '40'
          and case
            when (pricing->>'basePrice') ~ '^[0-9]+([.][0-9]{1,2})?$'
              and (pricing->>'taxes') ~ '^[0-9]+([.][0-9]{1,2})?$'
              and (pricing->>'total') ~ '^[0-9]+([.][0-9]{1,2})?$'
              and (pricing->>'kickoffDeposit') ~ '^[0-9]+([.][0-9]{1,2})?$'
            then (pricing->>'basePrice')::numeric > 0
              and (pricing->>'taxes')::numeric = 0
              and (pricing->>'total')::numeric = (pricing->>'basePrice')::numeric
              and (pricing->>'kickoffDeposit')::numeric = round((pricing->>'total')::numeric * 0.4, 2)
            else false
          end,
          false
        )
      );
  end if;
end;
$migration$;

alter table public.agreements enable row level security;
revoke all on table public.agreements from public, anon, authenticated;
grant insert (agreement_id, access_token_hash, client, project, pricing)
  on table public.agreements to anon, authenticated;

drop policy if exists agreements_public_insert on public.agreements;
create policy agreements_public_insert
  on public.agreements
  for insert
  to anon, authenticated
  with check (
    agreement_id ~ '^RDL-[A-F0-9]{32}$'
    and access_token_hash ~ '^[A-F0-9]{64}$'
    and jsonb_typeof(client) = 'object'
    and jsonb_typeof(project) = 'object'
    and jsonb_typeof(pricing) = 'object'
  );

create or replace function public.get_agreement_for_access(
  p_agreement_id text,
  p_access_token_hash text
)
returns table (
  agreement_id text,
  client jsonb,
  project jsonb,
  pricing jsonb,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.agreement_id, a.client, a.project, a.pricing, a.created_at
  from public.agreements as a
  where a.agreement_id = p_agreement_id
    and a.access_token_hash = p_access_token_hash
  limit 1
$$;

revoke all on function public.get_agreement_for_access(text, text) from public;
grant execute on function public.get_agreement_for_access(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
