-- supabase/migrations/0004_money_rls.sql

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

-- accounts
create policy "accounts: members readable"
  on public.accounts for select
  using (household_id in (select public.user_household_ids()));

create policy "accounts: adults writable"
  on public.accounts for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "accounts: adults updatable"
  on public.accounts for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "accounts: adults deletable"
  on public.accounts for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- categories: global defaults (household_id is null) readable by everyone; household-owned by members
create policy "categories: global readable"
  on public.categories for select
  using (household_id is null);

create policy "categories: household readable"
  on public.categories for select
  using (household_id in (select public.user_household_ids()));

create policy "categories: adults writable"
  on public.categories for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "categories: adults updatable"
  on public.categories for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- transactions
create policy "transactions: members readable"
  on public.transactions for select
  using (household_id in (select public.user_household_ids()));

create policy "transactions: adults writable"
  on public.transactions for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "transactions: adults updatable"
  on public.transactions for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "transactions: adults deletable"
  on public.transactions for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- balance trigger: maintain accounts.current_balance_cents
create or replace function public.tg_update_account_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  signed_delta bigint;
begin
  if tg_op = 'INSERT' then
    signed_delta := case new.direction when 'credit' then new.amount_cents else -new.amount_cents end;
    update public.accounts
      set current_balance_cents = current_balance_cents + signed_delta
      where id = new.account_id;
    return new;
  elsif tg_op = 'DELETE' then
    signed_delta := case old.direction when 'credit' then old.amount_cents else -old.amount_cents end;
    update public.accounts
      set current_balance_cents = current_balance_cents - signed_delta
      where id = old.account_id;
    return old;
  elsif tg_op = 'UPDATE' then
    update public.accounts
      set current_balance_cents = current_balance_cents
        - case old.direction when 'credit' then old.amount_cents else -old.amount_cents end
      where id = old.account_id;
    update public.accounts
      set current_balance_cents = current_balance_cents
        + case new.direction when 'credit' then new.amount_cents else -new.amount_cents end
      where id = new.account_id;
    return new;
  end if;
  return null;
end;
$$;

create trigger on_transactions_change
  after insert or update or delete on public.transactions
  for each row execute function public.tg_update_account_balance();
