alter table public.leads
  add column if not exists phone text,
  add column if not exists city text,
  add column if not exists industry text;

alter table public.leads
  drop constraint if exists leads_phone_length_check,
  add constraint leads_phone_length_check
    check (phone is null or length(btrim(phone)) between 5 and 40),
  drop constraint if exists leads_city_length_check,
  add constraint leads_city_length_check
    check (city is null or length(btrim(city)) between 1 and 120),
  drop constraint if exists leads_industry_length_check,
  add constraint leads_industry_length_check
    check (industry is null or length(btrim(industry)) between 1 and 120);

notify pgrst, 'reload schema';
