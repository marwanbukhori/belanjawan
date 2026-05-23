-- supabase/migrations/0007_recurring.sql

create extension if not exists pg_cron with schema extensions;

create type public.recurring_cadence as enum ('daily', 'weekly', 'monthly', 'yearly');

create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  member_id uuid not null references public.profiles(id),
  amount_cents bigint not null check (amount_cents > 0),
  direction public.txn_direction not null,
  description text not null default '',
  notes text,
  cadence public.recurring_cadence not null,
  interval_n int not null default 1 check (interval_n >= 1),
  next_run_at timestamptz not null,
  end_at timestamptz,
  active boolean not null default true,
  last_materialised_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.recurring_rules (household_id);
create index on public.recurring_rules (active, next_run_at) where active = true;

-- RLS
alter table public.recurring_rules enable row level security;

create policy "recurring_rules: members readable"
  on public.recurring_rules for select
  using (household_id in (select public.user_household_ids()));

create policy "recurring_rules: adults writable"
  on public.recurring_rules for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "recurring_rules: adults updatable"
  on public.recurring_rules for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "recurring_rules: adults deletable"
  on public.recurring_rules for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- Materialiser function: insert one transaction per rule where next_run_at <= now()
-- and active is true. Bumps next_run_at by the cadence interval.
create or replace function public.materialise_recurring_due()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  inserted int := 0;
begin
  for r in
    select * from public.recurring_rules
    where active = true and next_run_at <= now()
    and (end_at is null or end_at > now())
    order by next_run_at asc
    limit 500
  loop
    -- Insert the transaction
    insert into public.transactions (
      household_id, account_id, category_id, member_id,
      amount_cents, direction, occurred_at, description,
      notes, is_business
    ) values (
      r.household_id, r.account_id, r.category_id, r.member_id,
      r.amount_cents, r.direction, r.next_run_at, r.description,
      r.notes, false
    );

    -- Bump next_run_at
    update public.recurring_rules
       set next_run_at = case r.cadence
             when 'daily'   then r.next_run_at + (r.interval_n || ' days')::interval
             when 'weekly'  then r.next_run_at + (r.interval_n || ' weeks')::interval
             when 'monthly' then r.next_run_at + (r.interval_n || ' months')::interval
             when 'yearly'  then r.next_run_at + (r.interval_n || ' years')::interval
           end,
           last_materialised_at = now(),
           updated_at = now()
     where id = r.id;

    inserted := inserted + 1;
  end loop;
  return inserted;
end;
$$;

-- Schedule it nightly at 02:00 UTC
select cron.schedule(
  'materialise_recurring_due_daily',
  '0 2 * * *',
  $$ select public.materialise_recurring_due(); $$
);
