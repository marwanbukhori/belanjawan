import { createClient } from '@/lib/supabase/server';

export async function getCurrentHousehold() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('default_household_id')
    .eq('id', user.id)
    .single();

  const householdId = profile?.default_household_id;
  if (!householdId) return null;

  const { data: household } = await supabase
    .from('households')
    .select('id, name')
    .eq('id', householdId)
    .single();

  return household;
}

export async function listHouseholdMembers() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('household_members')
    .select('user_id, profiles ( display_name )')
    .order('joined_at');
  if (error) throw error;
  return (data ?? []).map((row) => ({
    user_id: row.user_id as string,
    display_name: (row.profiles as { display_name?: string } | null)?.display_name ?? 'Member',
  }));
}
