import { createClient } from '@/lib/supabase/server';

export type DashboardStats = {
  total_balance_cents: number;
  account_count: number;
  month_income_cents: number;
  month_expense_cents: number;
  month_net_cents: number;
  savings_rate: number | null; // 0..1 or null if income == 0
};

export type CashflowPoint = {
  month: string;        // ISO YYYY-MM-01
  month_label: string;  // "May", "Jun", ...
  income: number;       // cents
  expense: number;      // cents
};

export type CategorySlice = {
  category_id: string | null;
  name: string;
  icon: string | null;
  amount_cents: number;
};

function currentMonthBounds(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  return { start: new Date(Date.UTC(y, m, 1)), end: new Date(Date.UTC(y, m + 1, 1)) };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();
  const { start, end } = currentMonthBounds();

  const [{ data: accounts }, { data: monthTxns }] = await Promise.all([
    supabase.from('accounts').select('current_balance_cents').eq('archived', false),
    supabase
      .from('transactions')
      .select('amount_cents, direction')
      .gte('occurred_at', start.toISOString())
      .lt('occurred_at', end.toISOString()),
  ]);

  const total_balance_cents = (accounts ?? []).reduce((s, a) => s + (a.current_balance_cents ?? 0), 0);
  const account_count = (accounts ?? []).length;

  let month_income_cents = 0;
  let month_expense_cents = 0;
  for (const t of monthTxns ?? []) {
    if (t.direction === 'credit') month_income_cents += t.amount_cents ?? 0;
    else month_expense_cents += t.amount_cents ?? 0;
  }
  const month_net_cents = month_income_cents - month_expense_cents;
  const savings_rate = month_income_cents > 0 ? month_net_cents / month_income_cents : null;

  return { total_balance_cents, account_count, month_income_cents, month_expense_cents, month_net_cents, savings_rate };
}

export async function getMonthlyCashflow(months = 6): Promise<CashflowPoint[]> {
  const supabase = await createClient();
  const now = new Date();
  const startBoundary = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const endBoundary = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const { data: txns } = await supabase
    .from('transactions')
    .select('amount_cents, direction, occurred_at')
    .gte('occurred_at', startBoundary.toISOString())
    .lt('occurred_at', endBoundary.toISOString());

  // Initialise buckets
  const buckets: Map<string, CashflowPoint> = new Map();
  for (let i = 0; i < months; i++) {
    const d = new Date(Date.UTC(startBoundary.getUTCFullYear(), startBoundary.getUTCMonth() + i, 1));
    const key = d.toISOString().slice(0, 7); // YYYY-MM
    buckets.set(key, {
      month: d.toISOString().slice(0, 10),
      month_label: d.toLocaleString('en-MY', { month: 'short', timeZone: 'UTC' }),
      income: 0,
      expense: 0,
    });
  }

  for (const t of txns ?? []) {
    const key = t.occurred_at.slice(0, 7);
    const b = buckets.get(key);
    if (!b) continue;
    if (t.direction === 'credit') b.income += t.amount_cents ?? 0;
    else b.expense += t.amount_cents ?? 0;
  }

  return Array.from(buckets.values());
}

export async function getCategoryBreakdown(limit = 5): Promise<CategorySlice[]> {
  const supabase = await createClient();
  const { start, end } = currentMonthBounds();

  const { data: txns } = await supabase
    .from('transactions')
    .select('amount_cents, direction, category_id, category:categories ( id, name, icon )')
    .eq('direction', 'debit')
    .gte('occurred_at', start.toISOString())
    .lt('occurred_at', end.toISOString());

  // Group by category id
  const map = new Map<string, CategorySlice>();
  for (const t of txns ?? []) {
    const cat = (t.category as { id?: string; name?: string; icon?: string | null } | null) ?? null;
    const key = cat?.id ?? '__uncat';
    const prev = map.get(key);
    const amount = t.amount_cents ?? 0;
    if (prev) {
      prev.amount_cents += amount;
    } else {
      map.set(key, {
        category_id: cat?.id ?? null,
        name: cat?.name ?? 'Uncategorised',
        icon: cat?.icon ?? null,
        amount_cents: amount,
      });
    }
  }

  const arr = Array.from(map.values()).sort((a, b) => b.amount_cents - a.amount_cents);
  if (arr.length <= limit) return arr;

  const top = arr.slice(0, limit);
  const rest = arr.slice(limit);
  const other_cents = rest.reduce((s, x) => s + x.amount_cents, 0);
  if (other_cents > 0) {
    top.push({ category_id: null, name: 'Other', icon: '…', amount_cents: other_cents });
  }
  return top;
}

export type NextIncome = {
  amount_cents: number;
  description: string;
  occurs_on: string;     // ISO timestamp
  days_until: number;    // 0 = today, 1 = tomorrow, ...
};

/**
 * Find the user's next incoming recurring transaction (e.g., salary).
 * Returns null if there's no active recurring credit scheduled.
 */
export async function getNextIncome(): Promise<NextIncome | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('recurring_rules')
    .select('amount_cents, description, next_run_at')
    .eq('active', true)
    .eq('direction', 'credit')
    .gt('next_run_at', new Date().toISOString())
    .order('next_run_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  const next = new Date(data.next_run_at);
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const target = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth(), next.getUTCDate()));
  const msPerDay = 86_400_000;
  const days_until = Math.max(0, Math.round((target.getTime() - today.getTime()) / msPerDay));

  return {
    amount_cents: data.amount_cents,
    description: data.description || 'Income',
    occurs_on: data.next_run_at,
    days_until,
  };
}
