import Link from 'next/link';
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, CalendarClock, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCentsAsMyr } from '@/lib/money';
import type { NextIncome } from '@/lib/dashboard/queries';

function describeDays(d: number): string {
  if (d <= 0) return 'today';
  if (d === 1) return 'tomorrow';
  return `in ${d} days`;
}

/**
 * Hero "am I OK this month?" card.
 * Big net number, positive/negative tone, income/expense bar,
 * and (if known) a countdown to the next recurring income.
 */
export function CashflowHero({
  incomeCents,
  expenseCents,
  monthLabel,
  nextIncome,
}: {
  incomeCents: number;
  expenseCents: number;
  monthLabel: string;
  nextIncome: NextIncome | null;
}) {
  const netCents = incomeCents - expenseCents;
  const isPositive = netCents >= 0;
  const Arrow = isPositive ? ArrowUpRight : ArrowDownRight;
  const Trend = isPositive ? TrendingUp : TrendingDown;
  const ratio = incomeCents > 0 ? Math.min(100, (expenseCents / incomeCents) * 100) : 0;

  const nextDate = nextIncome
    ? new Date(nextIncome.occurs_on).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
    : null;

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-border/60',
        'shadow-elev-2 transition-all duration-300 ease-[var(--ease-apple)]',
        'hover:shadow-elev-3 hover:-translate-y-0.5',
        isPositive
          ? 'bg-[radial-gradient(circle_at_top_right,_#dcfce7,_white_55%)] dark:bg-[radial-gradient(circle_at_top_right,_rgba(34,197,94,0.10),_var(--card)_55%)]'
          : 'bg-[radial-gradient(circle_at_top_right,_#fde2dd,_white_55%)] dark:bg-[radial-gradient(circle_at_top_right,_rgba(216,116,106,0.12),_var(--card)_55%)]',
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/15"
      />

      <div className="relative p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Cashflow · {monthLabel}
            </p>
            <p className="text-sm text-muted-foreground">
              {isPositive ? "You're in the green this month." : "You're spending more than you earn this month."}
            </p>
          </div>
          <div
            className={cn(
              'flex size-12 items-center justify-center rounded-2xl shrink-0',
              'bg-white/70 backdrop-blur-md ring-1 transition-all duration-300 ease-[var(--ease-apple)]',
              'group-hover:scale-105',
              isPositive
                ? 'text-emerald-700 ring-emerald-200 dark:bg-white/5 dark:text-emerald-300 dark:ring-emerald-500/20'
                : 'text-red-700 ring-red-200 dark:bg-white/5 dark:text-red-300 dark:ring-red-500/20',
            )}
          >
            <Trend className="size-5" strokeWidth={2} />
          </div>
        </div>

        <div className="flex items-end gap-3">
          <p
            className={cn(
              'text-[44px] md:text-[56px] font-semibold leading-none tabular-nums tracking-[-0.03em]',
              isPositive ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300',
            )}
          >
            {isPositive ? '+' : '−'} {formatCentsAsMyr(Math.abs(netCents))}
          </p>
          <Arrow
            className={cn(
              'mb-2 size-6 shrink-0',
              isPositive ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300',
            )}
            strokeWidth={2.25}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Income <span className="text-foreground font-medium tabular-nums ml-1">{formatCentsAsMyr(incomeCents)}</span>
            </span>
            <span className="text-muted-foreground">
              Spent <span className="text-foreground font-medium tabular-nums ml-1">{formatCentsAsMyr(expenseCents)}</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-[color:var(--bronze-100)]/60 dark:bg-white/5 overflow-hidden">
            <div
              className={cn(
                'h-full transition-all duration-700 ease-[var(--ease-apple)]',
                isPositive ? 'bg-emerald-500/80' : 'bg-red-500/80',
              )}
              style={{ width: `${incomeCents > 0 ? ratio : 100}%` }}
            />
          </div>
          {incomeCents > 0 && (
            <p className="text-[11px] text-muted-foreground">
              {Math.round(ratio)}% of income spent
            </p>
          )}
        </div>

        {/* Next income / salary countdown */}
        <div className="pt-4 border-t border-border/40">
          {nextIncome ? (
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-white/70 backdrop-blur-md text-[color:var(--bronze-700)] ring-1 ring-[color:var(--bronze-200)] dark:bg-white/5 dark:text-[color:var(--bronze-300)] dark:ring-white/10 shrink-0">
                <CalendarClock className="size-4" strokeWidth={2} />
              </div>
              <p className="text-sm text-muted-foreground min-w-0 truncate">
                <span className="font-medium text-foreground">{nextIncome.description}</span>{' '}
                ({formatCentsAsMyr(nextIncome.amount_cents)}) {describeDays(nextIncome.days_until)}
                <span className="text-muted-foreground"> · {nextDate}</span>
              </p>
            </div>
          ) : (
            <Link
              href="/app/recurring/new"
              className="group/cta flex items-center gap-2.5 text-sm hover:text-foreground transition-colors"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-white/70 backdrop-blur-md text-[color:var(--bronze-700)] ring-1 ring-[color:var(--bronze-200)] dark:bg-white/5 dark:text-[color:var(--bronze-300)] dark:ring-white/10 shrink-0 transition-transform duration-200 group-hover/cta:scale-110">
                <Plus className="size-4" strokeWidth={2.25} />
              </div>
              <span className="text-muted-foreground group-hover/cta:text-foreground">
                Set up your salary as a recurring income →
              </span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
