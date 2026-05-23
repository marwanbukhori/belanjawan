import { formatCentsAsMyr } from '@/lib/money';
import type { CategorySlice } from '@/lib/dashboard/queries';
import { CategoryIcon } from '@/components/category-icon';

export function SpendingByCategory({ data }: { data: CategorySlice[] }) {
  if (data.length === 0) {
    return (
      <div className="rounded-3xl bg-surface-soft p-12 text-center text-muted-foreground">
        No spending tracked this month yet.
      </div>
    );
  }
  const total = data.reduce((s, d) => s + d.amount_cents, 0);

  return (
    <div className="rounded-3xl bg-surface-soft overflow-hidden">
      <ul className="divide-y divide-foreground/5">
        {data.map((d, i) => {
          const pct = total > 0 ? (d.amount_cents / total) * 100 : 0;
          return (
            <li key={d.category_id ?? `i-${i}`} className="p-6 md:px-8 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryIcon name={d.icon} size="md" />
                  <p className="font-medium truncate text-foreground">{d.name}</p>
                </div>
                <p className="font-semibold tabular-nums shrink-0">{formatCentsAsMyr(d.amount_cents)}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1 h-1 rounded-full bg-foreground/[0.06] overflow-hidden">
                  <div
                    className="h-full bg-[color:var(--bronze-500)] transition-all duration-700 ease-[var(--ease-apple)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground tabular-nums shrink-0 w-10 text-right">{pct.toFixed(0)}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
