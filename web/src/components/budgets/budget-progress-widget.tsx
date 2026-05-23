import Link from 'next/link';
import { listBudgetsWithProgress } from '@/lib/budgets/queries';
import { BudgetCard } from './budget-card';

export async function BudgetProgressWidget() {
  const budgets = await listBudgetsWithProgress();
  if (budgets.length === 0) {
    return (
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium uppercase text-muted-foreground tracking-wide">Budgets</h2>
          <Link href="/app/budgets/new" className="text-sm underline">Create one</Link>
        </div>
        <p className="text-sm text-muted-foreground">No budgets set yet.</p>
      </section>
    );
  }

  const top = budgets
    .map((b) => ({ ...b, pct: b.amount_cents > 0 ? b.spent_cents / b.amount_cents : 0 }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase text-muted-foreground tracking-wide">Top budgets</h2>
        <Link href="/app/budgets" className="text-sm underline">See all</Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {top.map((b) => <BudgetCard key={b.id} b={b} />)}
      </div>
    </section>
  );
}
