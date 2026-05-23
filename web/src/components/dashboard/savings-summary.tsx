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
        : 'Spending exceeds income';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
      <div className="rounded-3xl bg-surface-soft p-8 transition-shadow duration-300 hover:shadow-[0_2px_12px_rgba(28,22,16,0.05)]">
        <p className="text-sm text-muted-foreground">Total balance</p>
        <p className="mt-3 text-4xl md:text-5xl font-semibold tabular-nums tracking-[-0.03em] leading-none">
          {formatCentsAsMyr(totalBalanceCents)}
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          Across {accountCount} account{accountCount === 1 ? '' : 's'}
        </p>
      </div>

      <div className="rounded-3xl bg-surface-soft p-8 transition-shadow duration-300 hover:shadow-[0_2px_12px_rgba(28,22,16,0.05)]">
        <p className="text-sm text-muted-foreground">Savings rate</p>
        <p className={cn(
          'mt-3 text-4xl md:text-5xl font-semibold tabular-nums tracking-[-0.03em] leading-none',
          netCents >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
        )}>
          {savingsRate == null ? '—' : `${Math.round(savingsRate * 100)}%`}
        </p>
        <div className="mt-4 space-y-2">
          <div className="h-1 rounded-full bg-foreground/[0.06] overflow-hidden">
            <div
              className="h-full bg-emerald-500/80 transition-all duration-700 ease-[var(--ease-apple)]"
              style={{ width: `${ratePct}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">{savedLabel}</p>
        </div>
      </div>
    </div>
  );
}
