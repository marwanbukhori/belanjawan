-- supabase/migrations/0005_fix_household_creator_select.sql
--
-- Fix: Allow household creator to SELECT their own household immediately after
-- creation, before they have been added to household_members.
--
-- Without this policy, PostgREST's "return=representation" (triggered by
-- supabase-js .select() on insert) fails because the creator cannot see the
-- newly inserted row via the "members readable" policy, since they are not
-- yet a member.

create policy "households: creator readable"
  on public.households for select
  using (created_by = auth.uid());
