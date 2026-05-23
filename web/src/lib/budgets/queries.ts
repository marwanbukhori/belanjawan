import { createClient } from '@/lib/supabase/server';

export type BudgetWithProgress = {
  id: string;
  amount_cents: number;
  period_unit: 'month' | 'year';
  active: boolean;
  category: { id: string; name: string; icon: string | null } | null;
  member: { id: string; display_name: string } | null;
  spent_cents: number;
  period_start: string; // ISO date
  period_end: string;   // ISO date (exclusive)
};

function currentPeriodWindow(period: 'month' | 'year', now = new Date()) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  if (period === 'month') {
    const start = new Date(Date.UTC(y, m, 1));
    const end = new Date(Date.UTC(y, m + 1, 1));
    return { start, end };
  }
  const start = new Date(Date.UTC(y, 0, 1));
  const end = new Date(Date.UTC(y + 1, 0, 1));
  return { start, end };
}

export async function listBudgetsWithProgress(): Promise<BudgetWithProgress[]> {
  const supabase = await createClient();

  const { data: budgets, error } = await supabase
    .from('budgets')
    .select(`
      id, amount_cents, period_unit, active, category_id, member_id,
      category:categories ( id, name, icon ),
      member:profiles ( id, display_name )
    `)
    .eq('active', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!budgets || budgets.length === 0) return [];

  // For each budget, sum debit transactions in the current period window.
  // Group fetches by (period_unit) to minimise queries.
  const out: BudgetWithProgress[] = [];

  for (const b of budgets) {
    const { start, end } = currentPeriodWindow(b.period_unit as 'month' | 'year');

    let q = supabase
      .from('transactions')
      .select('amount_cents', { count: 'exact', head: false })
      .eq('direction', 'debit')
      .gte('occurred_at', start.toISOString())
      .lt('occurred_at', end.toISOString());

    if (b.category_id) q = q.eq('category_id', b.category_id);
    if (b.member_id) q = q.eq('member_id', b.member_id);

    const { data: txns, error: txErr } = await q;
    if (txErr) throw txErr;
    const spent = (txns ?? []).reduce((sum, t) => sum + (t.amount_cents ?? 0), 0);

    out.push({
      id: b.id,
      amount_cents: b.amount_cents,
      period_unit: b.period_unit as 'month' | 'year',
      active: b.active,
      category: (b.category ?? null) as unknown as BudgetWithProgress['category'],
      member: (b.member ?? null) as unknown as BudgetWithProgress['member'],
      spent_cents: spent,
      period_start: start.toISOString().slice(0, 10),
      period_end: end.toISOString().slice(0, 10),
    });
  }

  return out;
}

export async function getBudget(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('budgets')
    .select('id, amount_cents, period_unit, active, category_id, member_id')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}
