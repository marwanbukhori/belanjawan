-- supabase/migrations/0003_money.sql

create type public.account_kind as enum ('bank', 'ewallet', 'cash', 'card');
create type public.category_kind as enum ('expense', 'income', 'transfer');
create type public.zakat_treatment as enum ('income', 'savings', 'exempt', 'none');
create type public.txn_direction as enum ('debit', 'credit');

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  kind public.account_kind not null,
  current_balance_cents bigint not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.accounts (household_id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households(id) on delete cascade, -- null = global default
  name text not null,
  name_ms text,
  kind public.category_kind not null,
  tax_relief_code text,  -- references tax_relief_codes.code in v0.3
  zakat_treatment public.zakat_treatment not null default 'none',
  icon text,
  color text,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.categories (household_id);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  member_id uuid not null references public.profiles(id),
  amount_cents bigint not null check (amount_cents > 0),
  direction public.txn_direction not null,
  occurred_at timestamptz not null default now(),
  description text not null default '',
  notes text,
  is_business boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.transactions (household_id, occurred_at desc);
create index on public.transactions (account_id);
create index on public.transactions (category_id);
create index on public.transactions (member_id);
