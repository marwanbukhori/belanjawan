import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Camera } from 'lucide-react';
import {
  getDashboardStats,
  getMonthlyCashflow,
  getCategoryBreakdown,
  getNextIncome,
} from '@/lib/dashboard/queries';
import { PageHeader } from '@/components/shell/page-header';
import { SectionHeader } from '@/components/dashboard/section-header';
import { CashflowHero } from '@/components/dashboard/cashflow-hero';
import { SpendingByCategory } from '@/components/dashboard/spending-by-category';
import { SavingsSummary } from '@/components/dashboard/savings-summary';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { CashflowChart } from '@/components/dashboard/cashflow-chart';
import { CategoryDonut } from '@/components/dashboard/category-donut';
import { RecentTransactionsCard } from '@/components/dashboard/recent-transactions-card';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [stats, cashflow, breakdown, nextIncome] = await Promise.all([
    getDashboardStats(),
    getMonthlyCashflow(6),
    getCategoryBreakdown(5),
    getNextIncome(),
  ]);

  const monthLabel = new Date().toLocaleString('en-MY', { month: 'long' });
  const monthYearLabel = new Date().toLocaleString('en-MY', { month: 'long', year: 'numeric' });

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

      <div className="px-4 md:px-6 py-6 md:py-8 space-y-10 md:space-y-12">

        {/* 1 — Cashflow status (the "am I OK?" hero) */}
        <section>
          <SectionHeader title="Cashflow" hint={`Your money flow for ${monthYearLabel}`} />
          <CashflowHero
            incomeCents={stats.month_income_cents}
            expenseCents={stats.month_expense_cents}
            monthLabel={monthLabel}
            nextIncome={nextIncome}
          />
        </section>

        {/* 2 — Where it goes (top spending categories) */}
        <section>
          <SectionHeader
            title="Where it goes"
            hint="Top categories this month"
            actions={
              <Link
                href="/app/transactions"
                className="text-xs font-medium text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] hover:underline"
              >
                See all transactions
              </Link>
            }
          />
          <SpendingByCategory data={breakdown} />
        </section>

        {/* 3 — Savings */}
        <section>
          <SectionHeader title="Savings" hint="What's left after spending" />
          <SavingsSummary
            totalBalanceCents={stats.total_balance_cents}
            accountCount={stats.account_count}
            savingsRate={stats.savings_rate}
            netCents={stats.month_net_cents}
          />
        </section>

        {/* 4 — Quick actions */}
        <section>
          <SectionHeader title="Quick actions" hint="Set up your workflow" />
          <QuickActions />
        </section>

        {/* 5 — Insights (deeper analytics, less urgent) */}
        <section>
          <SectionHeader title="Insights" hint="Last 6 months" />
          <div className="grid gap-4 lg:grid-cols-3 min-w-0">
            <div className="min-w-0 lg:col-span-2">
              <CashflowChart data={cashflow} />
            </div>
            <div className="min-w-0">
              <CategoryDonut data={breakdown} monthLabel={monthYearLabel} />
            </div>
          </div>
        </section>

        {/* 6 — Recent activity */}
        <section>
          <SectionHeader
            title="Recent activity"
            actions={
              <Link
                href="/app/transactions"
                className="text-xs font-medium text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] hover:underline"
              >
                See all
              </Link>
            }
          />
          <RecentTransactionsCard />
        </section>

      </div>
    </main>
  );
}
