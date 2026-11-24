begin;

create table if not exists public.global_payment_receipts (
  transaction_id text primary key check (length(transaction_id) between 1 and 160),
  user_id uuid not null references auth.users (id) on delete restrict,
  product_id text not null check (product_id in ('gems_150', 'gems_500', 'gems_1200', 'pro_pass_monthly')),
  amount_usd_cents integer not null check (amount_usd_cents > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  subscription_id text,
  settled_at timestamptz not null default now(),
  constraint global_receipt_subscription_product check (
    (product_id = 'pro_pass_monthly' and subscription_id is not null)
    or (product_id <> 'pro_pass_monthly' and subscription_id is null)
  )
);

create index if not exists global_payment_receipts_user_settled_idx
  on public.global_payment_receipts (user_id, settled_at desc);

alter table public.global_payment_receipts enable row level security;

drop policy if exists global_payment_receipts_owner_read on public.global_payment_receipts;
create policy global_payment_receipts_owner_read
  on public.global_payment_receipts
  for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.global_payment_receipts from anon, authenticated;
grant select on public.global_payment_receipts to authenticated;
grant all on public.global_payment_receipts to service_role;

create table if not exists public.global_subscription_owners (
  subscription_id text primary key check (length(subscription_id) between 1 and 100),
  user_id uuid not null references auth.users (id) on delete restrict,
  variant_id text not null check (length(variant_id) between 1 and 32),
  created_at timestamptz not null default now()
);

alter table public.global_subscription_owners enable row level security;
revoke all on public.global_subscription_owners from public, anon, authenticated;
grant all on public.global_subscription_owners to service_role;

create or replace function public.register_global_subscription(
  p_subscription_id text,
  p_user_id uuid,
  p_variant_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := coalesce(auth.jwt() ->> 'role', '');
  v_existing public.global_subscription_owners%rowtype;
begin
  if v_role <> 'service_role' then
    raise exception using errcode = '42501', message = 'service_role_required';
  end if;
  if p_subscription_id is null or length(p_subscription_id) not between 1 and 100
      or p_user_id is null
      or p_variant_id is null or length(p_variant_id) not between 1 and 32 then
    raise exception using errcode = '22023', message = 'invalid_global_subscription';
  end if;

  insert into public.global_subscription_owners (subscription_id, user_id, variant_id)
    values (p_subscription_id, p_user_id, p_variant_id)
    on conflict (subscription_id) do nothing;

  select owner.*
    into v_existing
    from public.global_subscription_owners as owner
    where owner.subscription_id = p_subscription_id;
  if v_existing.user_id <> p_user_id or v_existing.variant_id <> p_variant_id then
    raise exception using errcode = '23505', message = 'global_subscription_reference_conflict';
  end if;
end;
$$;

revoke all on function public.register_global_subscription(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.register_global_subscription(text, uuid, text)
  to service_role;

create or replace function public.settle_global_payment(
  p_transaction_id text,
  p_user_id uuid,
  p_product_id text,
  p_amount_usd_cents integer,
  p_currency text,
  p_subscription_id text default null
)
returns table (
  applied boolean,
  credited_gems integer,
  gems_balance bigint,
  pro_expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := coalesce(auth.jwt() ->> 'role', '');
  v_expected_amount integer;
  v_gem_credit integer := 0;
  v_existing public.global_payment_receipts%rowtype;
  v_inserted_transaction_id text;
  v_gem_balance bigint;
  v_pro_expires_at timestamptz;
  v_subscription_owner public.global_subscription_owners%rowtype;
begin
  if v_role <> 'service_role' then
    raise exception using errcode = '42501', message = 'service_role_required';
  end if;
  if p_transaction_id is null or length(p_transaction_id) not between 1 and 160
      or p_user_id is null
      or p_amount_usd_cents is null
      or p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception using errcode = '22023', message = 'invalid_global_payment';
  end if;

  case p_product_id
    when 'gems_150' then v_expected_amount := 199; v_gem_credit := 150;
    when 'gems_500' then v_expected_amount := 499; v_gem_credit := 500;
    when 'gems_1200' then v_expected_amount := 999; v_gem_credit := 1200;
    when 'pro_pass_monthly' then v_expected_amount := 599;
    else raise exception using errcode = '22023', message = 'unknown_global_payment_product';
  end case;
  if p_amount_usd_cents <> v_expected_amount then
    raise exception using errcode = '22023', message = 'global_payment_amount_mismatch';
  end if;

  if p_product_id = 'pro_pass_monthly' then
    if p_subscription_id is null or length(p_subscription_id) not between 1 and 100 then
      raise exception using errcode = '22023', message = 'global_subscription_required';
    end if;
    select owner.*
      into v_subscription_owner
      from public.global_subscription_owners as owner
      where owner.subscription_id = p_subscription_id;
    if not found or v_subscription_owner.user_id <> p_user_id then
      raise exception using errcode = '42501', message = 'global_subscription_owner_mismatch';
    end if;
  elsif p_subscription_id is not null then
    raise exception using errcode = '22023', message = 'unexpected_global_subscription';
  end if;

  insert into public.global_payment_receipts (
    transaction_id,
    user_id,
    product_id,
    amount_usd_cents,
    currency,
    subscription_id
  )
  values (
    p_transaction_id,
    p_user_id,
    p_product_id,
    p_amount_usd_cents,
    p_currency,
    p_subscription_id
  )
  on conflict (transaction_id) do nothing
  returning transaction_id into v_inserted_transaction_id;

  if v_inserted_transaction_id is null then
    select receipt.*
      into v_existing
      from public.global_payment_receipts as receipt
      where receipt.transaction_id = p_transaction_id;
    if v_existing.user_id <> p_user_id
        or v_existing.product_id <> p_product_id
        or v_existing.amount_usd_cents <> p_amount_usd_cents
        or v_existing.currency <> p_currency
        or v_existing.subscription_id is distinct from p_subscription_id then
      raise exception using errcode = '23505', message = 'global_payment_reference_conflict';
    end if;

    select profile.gems_balance, profile.pro_expires_at
      into v_gem_balance, v_pro_expires_at
      from public.player_profiles as profile
      where profile.user_id = p_user_id;
    return query select false, v_gem_credit, coalesce(v_gem_balance, 0), v_pro_expires_at;
    return;
  end if;

  insert into public.player_profiles (user_id)
    values (p_user_id)
    on conflict (user_id) do nothing;

  if p_product_id = 'pro_pass_monthly' then
    update public.player_profiles as profile
      set is_pro_pass = true,
          pro_expires_at = greatest(coalesce(profile.pro_expires_at, now()), now()) + interval '1 month',
          updated_at = now()
      where profile.user_id = p_user_id
      returning profile.gems_balance, profile.pro_expires_at
        into v_gem_balance, v_pro_expires_at;
  else
    select delta_result.balance_after
      into v_gem_balance
      from public.apply_gem_delta(
        v_gem_credit,
        'payment_credit',
        'lemonsqueezy:' || p_transaction_id,
        p_user_id
      ) as delta_result;
  end if;

  return query select true, v_gem_credit, v_gem_balance, v_pro_expires_at;
end;
$$;

revoke all on function public.settle_global_payment(text, uuid, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.settle_global_payment(text, uuid, text, integer, text, text)
  to service_role;

commit;
