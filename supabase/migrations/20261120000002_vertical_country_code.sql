alter table public.verticals
  add column if not exists country_code text not null default 'ALL';

create index if not exists verticals_country_code_idx
  on public.verticals (country_code);

notify pgrst, 'reload schema';
