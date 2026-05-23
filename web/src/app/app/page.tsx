import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Camera } from 'lucide-react';
import { getDashboardStats, getMonthlyCashflow, getCategoryBreakdown } from '@/lib/dashboard/queries';
import { StatCard } from '@/components/dashboard/stat-card';
import { CashflowChart } from '@/components/dashboard/cashflow-chart';
import { CategoryDonut } from '@/components/dashboard/category-donut';
import { RecentTransactionsCard } from '@/components/dashboard/recent-transactions-card';
import { BudgetProgressWidget } from '@/components/budgets/budget-progress-widget';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [stats, cashflow, breakdown] = await Promise.all([
    getDashboardStats(),
    getMonthlyCashflow(6),
    getCategoryBreakdown(5),
  ]);

  const monthLabel = new Date().toLocaleString('en-MY', { month: 'long', year: 'numeric' });
  const savingsLabel =
    stats.savings_rate == null
      ? 'No income this month'
      : `Savings rate: ${Math.round(stats.savings_rate * 100)}%`;

  return (
    <main className="p-4 md:p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/app/receipts/new"><Camera className="size-4 mr-2" /> Snap</Link>
          </Button>
          <Button asChild>
            <Link href="/app/transactions/new">Add transaction</Link>
          </Button>
        </div>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Total balance"
          cents={stats.total_balance_cents}
          subtitle={`Across ${stats.account_count} account${stats.account_count === 1 ? '' : 's'}`}
        />
        <StatCard
          label="Income this month"
          cents={stats.month_income_cents}
          tone="positive"
        />
        <StatCard
          label="Expenses this month"
          cents={stats.month_expense_cents}
          tone="negative"
        />
        <StatCard
          label="Net this month"
          cents={stats.month_net_cents}
          tone={stats.month_net_cents >= 0 ? 'positive' : 'negative'}
          subtitle={savingsLabel}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <CashflowChart data={cashflow} />
        <CategoryDonut data={breakdown} monthLabel={monthLabel} />
      </section>

      <RecentTransactionsCard />

      <BudgetProgressWidget />
    </main>
  );
}
