-- supabase/migrations/0005_budgets.sql

create type public.budget_period as enum ('month', 'year');

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade, -- null = household-wide total
  member_id uuid references public.profiles(id) on delete cascade,     -- null = whole household
  period_unit public.budget_period not null default 'month',
  amount_cents bigint not null check (amount_cents > 0),
  effective_from date not null default current_date,
  effective_to date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.budgets (household_id);
create index on public.budgets (household_id, active) where active = true;

-- RLS
alter table public.budgets enable row level security;

create policy "budgets: members readable"
  on public.budgets for select
  using (household_id in (select public.user_household_ids()));

create policy "budgets: adults writable"
  on public.budgets for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "budgets: adults updatable"
  on public.budgets for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "budgets: adults deletable"
  on public.budgets for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );
