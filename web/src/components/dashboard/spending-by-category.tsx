import { formatCentsAsMyr } from '@/lib/money';
import type { CategorySlice } from '@/lib/dashboard/queries';

export function SpendingByCategory({ data }: { data: CategorySlice[] }) {
  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/80 p-8 text-center text-sm text-muted-foreground">
        No spending tracked this month yet.
      </div>
    );
  }
  const total = data.reduce((s, d) => s + d.amount_cents, 0);

  return (
    <div className="rounded-2xl border border-border/60 bg-card shadow-elev-1 overflow-hidden">
      <ul className="divide-y divide-border/60">
        {data.map((d, i) => {
          const pct = total > 0 ? (d.amount_cents / total) * 100 : 0;
          return (
            <li key={d.category_id ?? `i-${i}`} className="p-4 md:px-5 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[color:var(--bronze-50)] text-lg ring-1 ring-[color:var(--bronze-200)] dark:bg-white/5 dark:ring-white/10 shrink-0">
                    {d.icon ?? '·'}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{d.name}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {pct.toFixed(0)}% of spending
                    </p>
                  </div>
                </div>
                <p className="font-semibold tabular-nums text-sm shrink-0">
                  {formatCentsAsMyr(d.amount_cents)}
                </p>
              </div>
              <div className="h-1.5 rounded-full bg-[color:var(--bronze-100)]/50 dark:bg-white/5 overflow-hidden">
                <div
                  className="h-full bg-[color:var(--bronze-400)] dark:bg-[color:var(--bronze-500)] transition-all duration-700 ease-[var(--ease-apple)]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
