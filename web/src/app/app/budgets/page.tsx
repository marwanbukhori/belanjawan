import Link from 'next/link';
import { listBudgetsWithProgress } from '@/lib/budgets/queries';
import { BudgetCard } from '@/components/budgets/budget-card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function BudgetsPage() {
  const budgets = await listBudgetsWithProgress();

  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Budgets</h1>
        <Link href="/app/budgets/new">
          <Button>Add</Button>
        </Link>
      </div>

      {budgets.length === 0 ? (
        <div className="text-center text-muted-foreground py-12 border border-dashed rounded-md">
          <p>No budgets yet.</p>
          <p className="text-sm mt-1">Create one to start tracking against actual spending.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {budgets.map((b) => <BudgetCard key={b.id} b={b} />)}
        </div>
      )}
    </main>
  );
}
