import Link from 'next/link';
import {
  getDashboardStats,
  getMonthlyCashflow,
  getCategoryBreakdown,
  getNextIncome,
} from '@/lib/dashboard/queries';
import { getCurrentHousehold } from '@/lib/households/queries';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/shell/page-header';
import { SectionHeader } from '@/components/dashboard/section-header';
import { SectionDivider } from '@/components/dashboard/section-divider';
import { CashflowHero } from '@/components/dashboard/cashflow-hero';
import { SpendingByCategory } from '@/components/dashboard/spending-by-category';
import { SavingsSummary } from '@/components/dashboard/savings-summary';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { CashflowChart } from '@/components/dashboard/cashflow-chart';
import { CategoryDonut } from '@/components/dashboard/category-donut';
import { RecentTransactionsCard } from '@/components/dashboard/recent-transactions-card';
import { SetupNudge } from '@/components/dashboard/setup-nudge';

export const dynamic = 'force-dynamic';

function computeInitials(displayName: string | null | undefined, email: string | null | undefined): string {
  const source = displayName?.trim() || email?.split('@')[0] || '';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const second = parts[1]?.[0] ?? '';
  const joined = (first + second).toUpperCase();
  return joined || (email?.[0] ?? '?').toUpperCase();
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from('profiles').select('display_name').eq('id', user.id).single()
    : { data: null };

  const [stats, cashflow, breakdown, nextIncome, household, recurringCount] = await Promise.all([
    getDashboardStats(),
    getMonthlyCashflow(6),
    getCategoryBreakdown(5),
    getNextIncome(),
    getCurrentHousehold(),
    supabase
      .from('recurring_rules')
      .select('id', { count: 'exact', head: true })
      .eq('active', true)
      .then((r) => r.count ?? 0),
  ]);

  const needsSetup = recurringCount === 0;

  const now = new Date();
  const monthLabel = now.toLocaleString('en-MY', { month: 'long' });
  const monthYearLabel = now.toLocaleString('en-MY', { month: 'long', year: 'numeric' });
  const dateLabel = now.toLocaleDateString('en-MY', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  const initials = computeInitials(profile?.display_name, user?.email);
  const householdLabel = household?.name ?? 'Household';

  return (
    <main>
      <PageHeader
        title="Belanjawan."
        actions={
          <Link
            href="/app/settings"
            className="flex items-center gap-2.5 rounded-full pl-3 pr-1 py-1 transition-colors hover:bg-[color:var(--bronze-100)]/50 dark:hover:bg-[color:var(--bronze-500)]/10"
          >
            <div className="text-right min-w-0 leading-tight">
              <p className="text-[13px] font-medium truncate">{householdLabel}</p>
              <p className="text-[11px] text-muted-foreground truncate">{dateLabel}</p>
            </div>
            <span
              aria-hidden
              className="flex size-9 items-center justify-center rounded-full bg-[color:var(--bronze-500)] text-white text-xs font-semibold ring-1 ring-[color:var(--bronze-300)]/40 shadow-[0_4px_12px_-4px_rgba(163,133,102,0.45)]"
            >
              {initials}
            </span>
          </Link>
        }
      />

      <div className="px-6 md:px-10 py-6 md:py-12 space-y-12 md:space-y-16">

        {/* Setup nudge — only shown when no recurring rules exist */}
        {needsSetup && <SetupNudge />}

        {/* SECTION 1 — Above the fold: Cashflow status + Quick actions */}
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

          {/* Quick actions live in the same section. The divider sits
              inline with the label — emblem trails to the right. */}
          <div className="mt-8 md:mt-10 space-y-5">
            <SectionDivider label="Quick actions" />
            <QuickActions />
          </div>
        </section>

        <SectionDivider />

        {/* SECTION 2 — Where it goes */}
        <section>
          <SectionHeader
            title="Where it goes."
            subtitle="Top categories this month."
            link={{ href: '/app/transactions', label: 'See all transactions' }}
          />
          <SpendingByCategory data={breakdown} />
        </section>

        <SectionDivider />

        {/* SECTION 3 — Savings */}
        <section>
          <SectionHeader title="Savings." subtitle="What's left after spending." />
          <SavingsSummary
            totalBalanceCents={stats.total_balance_cents}
            accountCount={stats.account_count}
            savingsRate={stats.savings_rate}
            netCents={stats.month_net_cents}
          />
        </section>

        <SectionDivider />

        {/* SECTION 4 — Insights (deeper analytics, intentionally lower) */}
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

        <SectionDivider />

        {/* SECTION 5 — Recent activity */}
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
