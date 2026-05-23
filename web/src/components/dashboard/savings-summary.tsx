import { PiggyBank, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCentsAsMyr } from '@/lib/money';

export function SavingsSummary({
  totalBalanceCents,
  accountCount,
  savingsRate,
  netCents,
}: {
  totalBalanceCents: number;
  accountCount: number;
  savingsRate: number | null;
  netCents: number;
}) {
  const ratePct = savingsRate != null ? Math.max(0, Math.min(100, savingsRate * 100)) : 0;
  const savedLabel =
    savingsRate == null
      ? 'No income yet this month'
      : netCents >= 0
        ? `Saving ${Math.round(savingsRate * 100)}% of income`
        : `Spending exceeds income`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
      {/* Total balance card */}
      <div className="group relative overflow-hidden rounded-2xl border border-border/60 shadow-elev-1 transition-all duration-300 ease-[var(--ease-apple)] hover:shadow-elev-2 hover:-translate-y-0.5 bg-[radial-gradient(circle_at_top_right,_var(--bronze-100),_white_55%)] dark:bg-[radial-gradient(circle_at_top_right,_rgba(184,152,118,0.18),_var(--card)_55%)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/15"
        />
        <div className="relative p-5 md:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Total balance
            </p>
            <div className="flex size-10 items-center justify-center rounded-xl bg-white/70 backdrop-blur-md text-[color:var(--bronze-700)] ring-1 ring-[color:var(--bronze-200)] dark:bg-white/5 dark:text-[color:var(--bronze-300)] dark:ring-white/10 transition-transform duration-300 ease-[var(--ease-apple)] group-hover:scale-110 group-hover:-rotate-3">
              <PiggyBank className="size-[18px]" strokeWidth={2} />
            </div>
          </div>
          <p className="text-[28px] md:text-[32px] font-semibold tabular-nums tracking-[-0.025em] leading-none">
            {formatCentsAsMyr(totalBalanceCents)}
          </p>
          <p className="text-xs text-muted-foreground">
            Across {accountCount} account{accountCount === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Savings rate card */}
      <div className="group relative overflow-hidden rounded-2xl border border-border/60 shadow-elev-1 transition-all duration-300 ease-[var(--ease-apple)] hover:shadow-elev-2 hover:-translate-y-0.5 bg-card">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/15"
        />
        <div className="relative p-5 md:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Savings rate
            </p>
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20 transition-transform duration-300 ease-[var(--ease-apple)] group-hover:scale-110 group-hover:-rotate-3">
              <Sparkles className="size-[18px]" strokeWidth={2} />
            </div>
          </div>
          <p className={cn(
            'text-[28px] md:text-[32px] font-semibold tabular-nums tracking-[-0.025em] leading-none',
            netCents >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300',
          )}>
            {savingsRate == null ? '—' : `${Math.round(savingsRate * 100)}%`}
          </p>
          <div className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-[color:var(--bronze-100)]/50 dark:bg-white/5 overflow-hidden">
              <div
                className="h-full bg-emerald-500/80 transition-all duration-700 ease-[var(--ease-apple)]"
                style={{ width: `${ratePct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{savedLabel}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
