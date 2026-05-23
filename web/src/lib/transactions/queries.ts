import { createClient } from '@/lib/supabase/server';

export type TransactionRow = {
  id: string;
  amount_cents: number;
  direction: 'debit' | 'credit';
  occurred_at: string;
  description: string;
  category: { name: string; icon: string | null } | null;
  account: { name: string } | null;
};

export async function listTransactionsForCurrentHousehold(limit = 50): Promise<TransactionRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      id, amount_cents, direction, occurred_at, description,
      category:categories ( name, icon ),
      account:accounts ( name )
    `)
    .order('occurred_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as unknown as TransactionRow[];
}

export async function listAccountsForCurrentHousehold() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('accounts')
    .select('id, name, kind, current_balance_cents')
    .eq('archived', false)
    .order('name');
  if (error) throw error;
  return data ?? [];
}

export async function listCategoriesForCurrentHousehold() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, name_ms, kind, icon')
    .eq('archived', false)
    .order('name');
  if (error) throw error;
  return data ?? [];
}
