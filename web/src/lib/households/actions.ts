'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function createHouseholdAction(formData: FormData) {
  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { error: 'Household name is required.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // 1. household
  const { data: household, error: hErr } = await supabase
    .from('households')
    .insert({ name, created_by: user.id })
    .select('id')
    .single();
  if (hErr || !household) return { error: hErr?.message ?? 'Failed to create household.' };

  // 2. self as owner
  const { error: mErr } = await supabase
    .from('household_members')
    .insert({ household_id: household.id, user_id: user.id, role: 'owner' });
  if (mErr) return { error: mErr.message };

  // 3. default Cash account (best-effort; accounts table may not exist yet in v0.1-foundation order)
  const { error: aErr } = await supabase.from('accounts').insert({
    household_id: household.id,
    name: 'Cash',
    kind: 'cash',
  });
  if (aErr && !aErr.message.includes('relation "public.accounts" does not exist')) {
    // unexpected error — still proceed, but log
    console.warn('Default account insert failed:', aErr.message);
  }

  // 4. set as default household on profile
  await supabase
    .from('profiles')
    .update({ default_household_id: household.id })
    .eq('id', user.id);

  redirect('/onboarding/setup/salary');
}

export async function joinHouseholdAction(formData: FormData) {
  const token = String(formData.get('token') ?? '').trim();
  if (!token) return { error: 'Invite token required.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // 1. look up the invite (RLS allows reading unused, unexpired invites by anyone)
  const { data: invite, error: iErr } = await supabase
    .from('household_invites')
    .select('token, household_id, role, expires_at, used_at')
    .eq('token', token)
    .maybeSingle();

  if (iErr) return { error: iErr.message };
  if (!invite) return { error: 'Invite not found or expired.' };
  if (invite.used_at) return { error: 'Invite already used.' };
  if (new Date(invite.expires_at) <= new Date()) return { error: 'Invite expired.' };

  // 2. add member
  const { error: mErr } = await supabase.from('household_members').insert({
    household_id: invite.household_id,
    user_id: user.id,
    role: invite.role,
  });
  if (mErr) return { error: mErr.message };

  // 3. mark invite used
  await supabase
    .from('household_invites')
    .update({ used_at: new Date().toISOString(), used_by: user.id })
    .eq('token', token);

  // 4. set as default household
  await supabase
    .from('profiles')
    .update({ default_household_id: invite.household_id })
    .eq('id', user.id);

  redirect('/app');
}

export async function renameHouseholdAction(formData: FormData) {
  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { error: 'Household name is required.' };
  if (name.length > 80) return { error: 'Household name too long.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // Find the user's current household (owner-checked via RLS)
  const { data: profile } = await supabase
    .from('profiles')
    .select('default_household_id')
    .eq('id', user.id)
    .single();
  if (!profile?.default_household_id) return { error: 'No active household.' };

  const { error } = await supabase
    .from('households')
    .update({ name })
    .eq('id', profile.default_household_id);
  if (error) return { error: error.message };

  revalidatePath('/app/settings');
  revalidatePath('/app');
}
