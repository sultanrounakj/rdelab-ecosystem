alter table public.leads
  alter column client_id drop not null,
  add column if not exists company text,
  add column if not exists country text,
  add column if not exists service text,
  add column if not exists budget text,
  add column if not exists message text;

alter table public.leads
  drop constraint if exists leads_company_length_check,
  add constraint leads_company_length_check
    check (company is null or length(company) <= 200),
  drop constraint if exists leads_country_length_check,
  add constraint leads_country_length_check
    check (country is null or length(country) <= 120),
  drop constraint if exists leads_service_length_check,
  add constraint leads_service_length_check
    check (service is null or length(service) <= 120),
  drop constraint if exists leads_budget_check,
  add constraint leads_budget_check
    check (budget is null or budget in ('under-1000', '1000-5000', '5000-15000', '15000-plus')),
  drop constraint if exists leads_message_length_check,
  add constraint leads_message_length_check
    check (message is null or length(btrim(message)) between 1 and 5000);

create index if not exists leads_unassigned_created_at_idx
  on public.leads (created_at desc)
  where client_id is null;

grant insert on table public.leads to anon, authenticated;

drop policy if exists leads_public_contact_insert on public.leads;
create policy leads_public_contact_insert
  on public.leads
  for insert
  to anon, authenticated
  with check (
    client_id is null
    and source = 'contact_form'
    and status = 'new'
    and length(btrim(name)) between 1 and 120
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    and (company is null or length(company) <= 200)
    and (country is null or length(country) <= 120)
    and (service is null or length(service) <= 120)
    and (budget is null or budget in ('under-1000', '1000-5000', '5000-15000', '15000-plus'))
    and length(btrim(message)) between 1 and 5000
  );

notify pgrst, 'reload schema';
