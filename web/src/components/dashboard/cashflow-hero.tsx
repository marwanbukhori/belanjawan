import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCentsAsMyr } from '@/lib/money';

/**
 * Hero "am I OK this month?" card.
 * Big number, positive/negative tone, and a one-line summary.
 */
export function CashflowHero({
  incomeCents,
  expenseCents,
  monthLabel,
}: {
  incomeCents: number;
  expenseCents: number;
  monthLabel: string;
}) {
  const netCents = incomeCents - expenseCents;
  const isPositive = netCents >= 0;
  const Arrow = isPositive ? ArrowUpRight : ArrowDownRight;
  const Trend = isPositive ? TrendingUp : TrendingDown;
  const ratio = incomeCents > 0 ? Math.min(100, (expenseCents / incomeCents) * 100) : 0;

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
      {/* Top hairline highlight */}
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

        {/* Income vs expense breakdown bar */}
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
      </div>
    </div>
  );
}
