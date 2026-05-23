'use server';

import { redirect } from 'next/navigation';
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

  redirect('/app');
}
