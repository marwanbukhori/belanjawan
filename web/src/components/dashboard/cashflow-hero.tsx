import Link from 'next/link';
import { ArrowUpRight, ArrowDownRight, CalendarClock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCentsAsMyr } from '@/lib/money';
import type { NextIncome } from '@/lib/dashboard/queries';

function describeDays(d: number): string {
  if (d <= 0) return 'today';
  if (d === 1) return 'tomorrow';
  return `in ${d} days`;
}

export function CashflowHero({
  incomeCents,
  expenseCents,
  monthLabel,
  monthYearLabel,
  nextIncome,
}: {
  incomeCents: number;
  expenseCents: number;
  monthLabel: string;
  monthYearLabel: string;
  nextIncome: { amount_cents: number; description: string; occurs_on: string; days_until: number } | null;
}) {
  const netCents = incomeCents - expenseCents;
  const isPositive = netCents >= 0;
  const Arrow = isPositive ? ArrowUpRight : ArrowDownRight;
  const ratio = incomeCents > 0 ? Math.min(100, (expenseCents / incomeCents) * 100) : 0;
  const nextDate = nextIncome
    ? new Date(nextIncome.occurs_on).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
    : null;

  return (
    <div className="rounded-3xl bg-surface-soft p-6 md:p-10 space-y-5 md:space-y-6 transition-shadow duration-300 hover:shadow-[0_2px_12px_rgba(28,22,16,0.05)]">
      {/* Internal section title (moved from external SectionHeader so the
          card itself feels like the first thing on the page) */}
      <div>
        <h2 className="text-2xl md:text-3xl font-semibold tracking-[-0.03em] text-foreground">
          Cashflow.
        </h2>
        <p className="mt-1 text-sm md:text-base text-muted-foreground">
          Your money flow for {monthYearLabel}.
        </p>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.1em] text-muted-foreground">{monthLabel}</p>
        <div className="mt-2 flex items-end gap-3">
          <p className={cn(
            'text-5xl md:text-7xl font-semibold leading-none tabular-nums tracking-[-0.035em]',
            isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
          )}>
            {isPositive ? '+' : '−'}{formatCentsAsMyr(Math.abs(netCents))}
          </p>
          <Arrow
            className={cn(
              'mb-2 size-6 md:size-7 shrink-0',
              isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
            )}
            strokeWidth={2.25}
          />
        </div>
        <p className="mt-3 text-base md:text-lg text-foreground/70">
          {isPositive ? "You're in the green this month." : "Spending more than you earn this month."}
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Income <span className="ml-1.5 text-foreground font-medium tabular-nums">{formatCentsAsMyr(incomeCents)}</span>
          </span>
          <span className="text-muted-foreground">
            Spent <span className="ml-1.5 text-foreground font-medium tabular-nums">{formatCentsAsMyr(expenseCents)}</span>
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-foreground/[0.06] overflow-hidden">
          <div
            className={cn(
              'h-full transition-all duration-700 ease-[var(--ease-apple)]',
              isPositive ? 'bg-emerald-500/80' : 'bg-red-500/80',
            )}
            style={{ width: `${incomeCents > 0 ? ratio : 100}%` }}
          />
        </div>
      </div>

      <div className="pt-2">
        {nextIncome ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarClock className="size-4" strokeWidth={2} />
            <span>
              <span className="font-medium text-foreground">{nextIncome.description}</span>{' '}
              ({formatCentsAsMyr(nextIncome.amount_cents)}) {describeDays(nextIncome.days_until)} · {nextDate}
            </span>
          </p>
        ) : (
          <Link
            href="/app/recurring/new"
            className="inline-flex items-center gap-1 text-sm font-medium text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] hover:underline"
          >
            Set up your salary as recurring <span aria-hidden>›</span>
          </Link>
        )}
      </div>
    </div>
  );
}
