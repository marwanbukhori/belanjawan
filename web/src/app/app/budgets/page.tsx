import Link from 'next/link';
import { listBudgetsWithProgress } from '@/lib/budgets/queries';
import { BudgetCard } from '@/components/budgets/budget-card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function BudgetsPage() {
  const budgets = await listBudgetsWithProgress();

  return (
    <main>
      <PageHeader
        title="Budgets."
        actions={
          <Button asChild className="rounded-full" size="sm">
            <Link href="/app/budgets/new">Add</Link>
          </Button>
        }
      />

      <div className="px-6 md:px-10 py-6 md:py-12">
        {budgets.length === 0 ? (
          <div className="rounded-3xl bg-surface-soft text-center text-muted-foreground py-16 px-6">
            <p>No budgets yet.</p>
            <p className="text-sm mt-1">Create one to start tracking against actual spending.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {budgets.map((b) => <BudgetCard key={b.id} b={b} />)}
          </div>
        )}
      </div>
    </main>
  );
}
