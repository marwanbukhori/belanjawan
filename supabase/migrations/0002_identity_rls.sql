-- supabase/migrations/0002_identity_rls.sql

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;

-- profiles: a user can read their own row + rows of co-members
create policy "profiles: self readable"
  on public.profiles for select
  using (id = auth.uid());

create policy "profiles: co-members readable"
  on public.profiles for select
  using (
    id in (
      select user_id from public.household_members
      where household_id in (select public.user_household_ids())
    )
  );

create policy "profiles: self updatable"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- households: members can read; owners can update
create policy "households: members readable"
  on public.households for select
  using (id in (select public.user_household_ids()));

create policy "households: anyone authenticated can insert (becomes creator)"
  on public.households for insert
  with check (created_by = auth.uid());

create policy "households: owners updatable"
  on public.households for update
  using (
    id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
  );

-- household_members: members can see other members
create policy "household_members: members readable"
  on public.household_members for select
  using (household_id in (select public.user_household_ids()));

create policy "household_members: self-insert when joining"
  on public.household_members for insert
  with check (user_id = auth.uid());

create policy "household_members: owners can manage"
  on public.household_members for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
  );

create policy "household_members: owners can delete (except self)"
  on public.household_members for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
    and user_id <> auth.uid()
  );

-- household_invites: members of the household can read; owners can create
create policy "household_invites: members readable"
  on public.household_invites for select
  using (household_id in (select public.user_household_ids()));

create policy "household_invites: owners can create"
  on public.household_invites for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
    and created_by = auth.uid()
  );

-- household_invites: special policy for redemption — anyone can read by token to validate
-- (used by the join flow before the user is a member). Token is the secret.
create policy "household_invites: token-readable for redemption"
  on public.household_invites for select
  using (used_at is null and expires_at > now());

-- household_invites: anyone authenticated may mark an invite used (via secure function below)
create policy "household_invites: redeemer can mark used"
  on public.household_invites for update
  using (used_at is null and expires_at > now())
  with check (used_by = auth.uid() and used_at is not null);
