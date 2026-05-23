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
              className="md:hidden rounded-full shadow-elev-1 hover:shadow-elev-2 transition-shadow"
              aria-label="Snap a receipt"
            >
              <Link href="/app/receipts/new"><Camera className="size-4" /></Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="hidden md:inline-flex rounded-full shadow-elev-1 hover:shadow-elev-2 transition-shadow"
            >
              <Link href="/app/receipts/new"><Camera className="size-4 mr-2" /> Snap</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="md:hidden rounded-full hover:shadow-elev-2 transition-shadow"
            >
              <Link href="/app/transactions/new">Add</Link>
            </Button>
            <Button
              asChild
              className="hidden md:inline-flex rounded-full hover:shadow-elev-2 transition-shadow"
            >
              <Link href="/app/transactions/new">Add transaction</Link>
            </Button>
          </>
        }
      />

      <div className="px-4 md:px-6 py-8 md:py-16 space-y-16 md:space-y-24">

        {/* 1 — Cashflow status */}
        <section>
          <SectionHeader
            title="Cashflow."
            subtitle={`Your money flow for ${monthYearLabel}.`}
          />
          <CashflowHero
            incomeCents={stats.month_income_cents}
            expenseCents={stats.month_expense_cents}
            monthLabel={monthLabel}
            nextIncome={nextIncome}
          />
        </section>

        {/* 2 — Where it goes */}
        <section>
          <SectionHeader
            title="Where it goes."
            subtitle="Top categories this month."
            link={{ href: '/app/transactions', label: 'See all transactions' }}
          />
          <SpendingByCategory data={breakdown} />
        </section>

        {/* 3 — Savings */}
        <section>
          <SectionHeader title="Savings." subtitle="What's left after spending." />
          <SavingsSummary
            totalBalanceCents={stats.total_balance_cents}
            accountCount={stats.account_count}
            savingsRate={stats.savings_rate}
            netCents={stats.month_net_cents}
          />
        </section>

        {/* 4 — Quick actions */}
        <section>
          <SectionHeader title="Quick actions." subtitle="Set up your workflow." />
          <QuickActions />
        </section>

        {/* 5 — Insights */}
        <section>
          <SectionHeader title="Insights." subtitle="Last 6 months." />
          <div className="grid gap-4 md:gap-6 lg:grid-cols-3 min-w-0">
            <div className="min-w-0 lg:col-span-2 rounded-3xl bg-surface-soft overflow-hidden">
              <CashflowChart data={cashflow} />
            </div>
            <div className="min-w-0 rounded-3xl bg-surface-soft overflow-hidden">
              <CategoryDonut data={breakdown} monthLabel={monthYearLabel} />
            </div>
          </div>
        </section>

        {/* 6 — Recent activity */}
        <section>
          <SectionHeader
            title="Recent activity."
            link={{ href: '/app/transactions', label: 'See all' }}
          />
          <div className="rounded-3xl bg-surface-soft overflow-hidden">
            <RecentTransactionsCard />
          </div>
        </section>

      </div>
    </main>
  );
}
