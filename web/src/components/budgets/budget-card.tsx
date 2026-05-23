import Link from 'next/link';
import { formatCentsAsMyr } from '@/lib/money';
import type { BudgetWithProgress } from '@/lib/budgets/queries';
import { Card, CardContent } from '@/components/ui/card';

export function BudgetCard({ b }: { b: BudgetWithProgress }) {
  const pct = b.amount_cents > 0 ? Math.min(100, (b.spent_cents / b.amount_cents) * 100) : 0;
  const over = b.spent_cents > b.amount_cents;
  const label = b.category?.name ?? 'Whole household';
  const periodLabel = b.period_unit === 'month' ? 'this month' : 'this year';

  return (
    <Link href={`/app/budgets/${b.id}/edit`} className="block">
      <Card className="hover:bg-accent/40 transition-colors">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg shrink-0">{b.category?.icon ?? '📊'}</span>
              <span className="font-medium truncate">{label}</span>
              {b.member && (
                <span className="text-xs text-muted-foreground truncate">· {b.member.display_name}</span>
              )}
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{periodLabel}</span>
          </div>

          <div className="h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className={over ? 'h-full bg-destructive' : 'h-full bg-primary'}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className={over ? 'text-destructive font-medium' : 'text-muted-foreground'}>
              {formatCentsAsMyr(b.spent_cents)} / {formatCentsAsMyr(b.amount_cents)}
            </span>
            <span className={over ? 'text-destructive font-medium' : 'text-muted-foreground'}>
              {pct.toFixed(0)}%
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
