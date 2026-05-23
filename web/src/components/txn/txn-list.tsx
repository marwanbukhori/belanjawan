import { formatCentsAsMyr } from '@/lib/money';
import type { TransactionRow } from '@/lib/transactions/queries';
import { CategoryIcon } from '@/components/category-icon';

export function TxnList({ rows }: { rows: TransactionRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-12">
        <p>No transactions yet.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y">
      {rows.map((r) => {
        const isCredit = r.direction === 'credit';
        return (
          <li key={r.id} className="flex items-center justify-between py-3 px-4">
            <div className="flex items-center gap-3 min-w-0">
              <CategoryIcon name={r.category?.icon} size="md" />
              <div className="min-w-0">
                <p className="font-medium truncate">{r.description || (r.category?.name ?? 'Untitled')}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {r.category?.name} · {r.account?.name} · {new Date(r.occurred_at).toLocaleDateString('en-MY')}
                </p>
              </div>
            </div>
            <span className={isCredit ? 'text-emerald-400 font-medium' : 'font-medium'}>
              {isCredit ? '+' : '−'} {formatCentsAsMyr(r.amount_cents)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
