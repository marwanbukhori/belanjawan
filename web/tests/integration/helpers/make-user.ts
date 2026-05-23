import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

export async function makeUser(opts: { displayName?: string } = {}) {
  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });
  const email = `test-${randomUUID()}@belanjawan.test`;
  const password = randomUUID();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: opts.displayName ?? 'Test User' },
  });
  if (error || !data.user) throw error ?? new Error('createUser failed');

  // sign in as this user to get a regular client
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const { error: signInError } = await userClient.auth.signInWithPassword({
    email,
    password,
  });
  if (signInError) throw signInError;

  return { id: data.user.id, email, client: userClient, admin };
}

export async function deleteUser(admin: SupabaseClient, id: string) {
  await admin.auth.admin.deleteUser(id);
}

export async function makeUserWithHousehold(name: string) {
  const u = await makeUser({ displayName: name });

  // Create a household via service role (bypasses RLS for setup)
  const { data: hh, error: hErr } = await u.admin
    .from('households')
    .insert({ name: `${name}'s house`, created_by: u.id })
    .select('id')
    .single();
  if (hErr || !hh) throw hErr ?? new Error('household create failed');

  const { error: mErr } = await u.admin
    .from('household_members')
    .insert({ household_id: hh.id, user_id: u.id, role: 'owner' });
  if (mErr) throw mErr;

  const { data: acct, error: aErr } = await u.admin
    .from('accounts')
    .insert({ household_id: hh.id, name: 'Cash', kind: 'cash' })
    .select('id')
    .single();
  if (aErr || !acct) throw aErr ?? new Error('account create failed');

  return { ...u, householdId: hh.id, accountId: acct.id };
}
