import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Camera, Wallet, TrendingUp, TrendingDown, Scale } from 'lucide-react';
import { getDashboardStats, getMonthlyCashflow, getCategoryBreakdown } from '@/lib/dashboard/queries';
import { StatCard } from '@/components/dashboard/stat-card';
import { CashflowChart } from '@/components/dashboard/cashflow-chart';
import { CategoryDonut } from '@/components/dashboard/category-donut';
import { RecentTransactionsCard } from '@/components/dashboard/recent-transactions-card';
import { BudgetProgressWidget } from '@/components/budgets/budget-progress-widget';
import { PageHeader } from '@/components/shell/page-header';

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
    <main>
      <PageHeader
        title="Belanjawan."
        actions={
          <>
            <Button
              asChild
              variant="outline"
              size="icon"
              className="md:hidden shadow-elev-1 hover:shadow-elev-2 transition-shadow"
              aria-label="Snap a receipt"
            >
              <Link href="/app/receipts/new"><Camera className="size-4" /></Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="hidden md:inline-flex shadow-elev-1 hover:shadow-elev-2 transition-shadow"
            >
              <Link href="/app/receipts/new"><Camera className="size-4 mr-2" /> Snap</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="md:hidden shadow-bronze hover:shadow-elev-3 hover:-translate-y-0.5 transition-all"
            >
              <Link href="/app/transactions/new">Add</Link>
            </Button>
            <Button
              asChild
              className="hidden md:inline-flex shadow-bronze hover:shadow-elev-3 hover:-translate-y-0.5 transition-all"
            >
              <Link href="/app/transactions/new">Add transaction</Link>
            </Button>
          </>
        }
      />

      <div className="p-4 md:p-6 space-y-6">
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <StatCard
          label="Total balance"
          cents={stats.total_balance_cents}
          subtitle={`Across ${stats.account_count} account${stats.account_count === 1 ? '' : 's'}`}
          tone="brand"
          icon={Wallet}
        />
        <StatCard
          label="Income this month"
          cents={stats.month_income_cents}
          tone="positive"
          icon={TrendingUp}
        />
        <StatCard
          label="Expenses this month"
          cents={stats.month_expense_cents}
          tone="negative"
          icon={TrendingDown}
        />
        <StatCard
          label="Net this month"
          cents={stats.month_net_cents}
          tone={stats.month_net_cents >= 0 ? 'positive' : 'negative'}
          subtitle={savingsLabel}
          icon={Scale}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3 min-w-0">
        <div className="min-w-0 lg:col-span-2">
          <CashflowChart data={cashflow} />
        </div>
        <div className="min-w-0">
          <CategoryDonut data={breakdown} monthLabel={monthLabel} />
        </div>
      </section>

      <RecentTransactionsCard />

      <BudgetProgressWidget />
      </div>
    </main>
  );
}
