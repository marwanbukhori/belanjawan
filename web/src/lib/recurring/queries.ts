import { createClient } from '@/lib/supabase/server';

export type RecurringRuleRow = {
  id: string;
  amount_cents: number;
  direction: 'debit' | 'credit';
  description: string;
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval_n: number;
  next_run_at: string;
  end_at: string | null;
  active: boolean;
  category: { id: string; name: string; icon: string | null } | null;
  account: { id: string; name: string } | null;
};

export async function listRecurringRules(): Promise<RecurringRuleRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('recurring_rules')
    .select(`
      id, amount_cents, direction, description, cadence, interval_n,
      next_run_at, end_at, active,
      category:categories ( id, name, icon ),
      account:accounts ( id, name )
    `)
    .order('next_run_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as RecurringRuleRow[];
}

export async function getRecurringRule(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('recurring_rules')
    .select('id, account_id, category_id, member_id, amount_cents, direction, description, notes, cadence, interval_n, next_run_at, end_at, active')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}
