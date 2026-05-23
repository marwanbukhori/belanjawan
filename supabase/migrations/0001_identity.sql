-- supabase/migrations/0001_identity.sql

-- 1. profiles: 1:1 with auth.users
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  default_household_id uuid,
  locale text not null default 'en-MY' check (locale in ('en-MY', 'ms-MY')),
  state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. households
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  base_currency char(3) not null default 'MYR',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 3. household_members
create type public.household_role as enum ('owner', 'adult', 'viewer');

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.household_role not null default 'adult',
  is_taxpayer boolean not null default true,
  display_name_in_household text,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index on public.household_members (user_id);

-- 4. household_invites
create table public.household_invites (
  token text primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  role public.household_role not null default 'adult',
  created_by uuid not null references public.profiles(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 5. trigger: create profile row on auth.users insert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. helper function: list household_ids the calling user is a member of
create or replace function public.user_household_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id from public.household_members
  where user_id = auth.uid();
$$;
