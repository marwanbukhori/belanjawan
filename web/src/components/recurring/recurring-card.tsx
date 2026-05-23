import Link from 'next/link';
import { formatCentsAsMyr } from '@/lib/money';
import type { RecurringRuleRow } from '@/lib/recurring/queries';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const cadenceLabel: Record<RecurringRuleRow['cadence'], string> = {
  daily: 'day',
  weekly: 'week',
  monthly: 'month',
  yearly: 'year',
};

export function RecurringCard({ r }: { r: RecurringRuleRow }) {
  const isCredit = r.direction === 'credit';
  const nextRun = new Date(r.next_run_at);
  const overdue = nextRun.getTime() < Date.now() && r.active;
  const cadenceText = r.interval_n === 1
    ? `Every ${cadenceLabel[r.cadence]}`
    : `Every ${r.interval_n} ${cadenceLabel[r.cadence]}s`;

  return (
    <Link href={`/app/recurring/${r.id}/edit`} className="block">
      <Card className="hover:bg-accent/40 transition-colors">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg shrink-0">{r.category?.icon ?? '🔁'}</span>
              <p className="font-medium truncate">{r.description || (r.category?.name ?? 'Recurring')}</p>
            </div>
            <span className={isCredit ? 'text-emerald-400 font-medium tabular-nums shrink-0' : 'font-medium tabular-nums shrink-0'}>
              {isCredit ? '+' : '−'} {formatCentsAsMyr(r.amount_cents)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="truncate">{cadenceText} · {r.category?.name} · {r.account?.name}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              {overdue && <Badge variant="destructive" className="text-[10px] py-0">Due</Badge>}
              {!r.active && <Badge variant="secondary" className="text-[10px] py-0">Paused</Badge>}
              <span>Next: {nextRun.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
