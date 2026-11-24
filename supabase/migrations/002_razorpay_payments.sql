begin;

create table if not exists public.razorpay_payment_receipts (
  payment_id text primary key,
  user_id uuid not null references auth.users (id) on delete restrict,
  order_id text,
  subscription_id text,
  product_id text not null check (product_id in ('gems_150', 'gems_500', 'gems_1200', 'pro_pass_monthly')),
  amount_paise integer not null check (amount_paise > 0),
  settled_at timestamptz not null default now(),
  constraint razorpay_receipt_order_or_subscription check (
    (product_id = 'pro_pass_monthly' and subscription_id is not null)
    or (product_id <> 'pro_pass_monthly' and order_id is not null)
  )
);

create index if not exists razorpay_payment_receipts_user_settled_idx
  on public.razorpay_payment_receipts (user_id, settled_at desc);

alter table public.razorpay_payment_receipts enable row level security;

drop policy if exists razorpay_payment_receipts_owner_read on public.razorpay_payment_receipts;
create policy razorpay_payment_receipts_owner_read
  on public.razorpay_payment_receipts
  for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.razorpay_payment_receipts from anon, authenticated;
grant select on public.razorpay_payment_receipts to authenticated;

create or replace function public.settle_razorpay_payment(
  p_user_id uuid,
  p_payment_id text,
  p_order_id text,
  p_subscription_id text,
  p_product_id text,
  p_amount_paise integer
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
  v_inserted_payment_id text;
  v_existing record;
  v_gem_balance bigint;
  v_gems_spent_total bigint;
  v_pro_expires_at timestamptz;
  v_gem_applied boolean;
begin
  if v_role <> 'service_role' then
    raise exception using errcode = '42501', message = 'service_role_required';
  end if;
  if p_user_id is null
      or p_payment_id is null or length(p_payment_id) not between 1 and 100
      or p_product_id is null
      or p_amount_paise is null then
    raise exception using errcode = '22023', message = 'invalid_payment_settlement';
  end if;

  case p_product_id
    when 'gems_150' then v_expected_amount := 4900; v_gem_credit := 150;
    when 'gems_500' then v_expected_amount := 14900; v_gem_credit := 500;
    when 'gems_1200' then v_expected_amount := 29900; v_gem_credit := 1200;
    when 'pro_pass_monthly' then v_expected_amount := 19900;
    else raise exception using errcode = '22023', message = 'unknown_payment_product';
  end case;

  if p_amount_paise <> v_expected_amount then
    raise exception using errcode = '22023', message = 'payment_amount_mismatch';
  end if;

  insert into public.razorpay_payment_receipts (
    payment_id,
    user_id,
    order_id,
    subscription_id,
    product_id,
    amount_paise
  )
  values (
    p_payment_id,
    p_user_id,
    p_order_id,
    p_subscription_id,
    p_product_id,
    p_amount_paise
  )
  on conflict (payment_id) do nothing
  returning payment_id into v_inserted_payment_id;

  if v_inserted_payment_id is null then
    select receipt.*
      into v_existing
      from public.razorpay_payment_receipts as receipt
      where receipt.payment_id = p_payment_id;
    if v_existing.user_id <> p_user_id
        or v_existing.order_id is distinct from p_order_id
        or v_existing.subscription_id is distinct from p_subscription_id
        or v_existing.product_id <> p_product_id
        or v_existing.amount_paise <> p_amount_paise then
      raise exception using errcode = '23505', message = 'payment_reference_conflict';
    end if;

    select profile.gems_balance, profile.gems_spent_total, profile.pro_expires_at
      into v_gem_balance, v_gems_spent_total, v_pro_expires_at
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
    select delta_result.balance_after, delta_result.gems_spent_total, delta_result.applied
      into v_gem_balance, v_gems_spent_total, v_gem_applied
      from public.apply_gem_delta(
        v_gem_credit,
        'payment_credit',
        p_payment_id,
        p_user_id
      ) as delta_result;
  end if;

  return query select true, v_gem_credit, v_gem_balance, v_pro_expires_at;
end;
$$;

revoke all on function public.settle_razorpay_payment(uuid, text, text, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.settle_razorpay_payment(uuid, text, text, text, text, integer)
  to service_role;

commit;
