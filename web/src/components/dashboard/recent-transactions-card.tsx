import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCentsAsMyr } from '@/lib/money';
import { listTransactionsForCurrentHousehold, type TransactionRow } from '@/lib/transactions/queries';
import { CategoryIcon } from '@/components/category-icon';

function MobileRow({ r }: { r: TransactionRow }) {
  const isCredit = r.direction === 'credit';
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <CategoryIcon name={r.category?.icon} size="sm" />
        <div className="min-w-0">
          <p className="font-medium truncate">{r.description || (r.category?.name ?? 'Untitled')}</p>
          <p className="text-xs text-muted-foreground truncate">
            {r.category?.name} · {r.account?.name} · {new Date(r.occurred_at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}
          </p>
        </div>
      </div>
      <span className={(isCredit ? 'text-emerald-400 ' : '') + 'font-medium tabular-nums shrink-0'}>
        {isCredit ? '+' : '−'} {formatCentsAsMyr(r.amount_cents)}
      </span>
    </li>
  );
}

export async function RecentTransactionsCard() {
  const rows = await listTransactionsForCurrentHousehold(8);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Recent activity</CardTitle>
        <Link href="/app/transactions" className="text-sm underline text-muted-foreground">See all</Link>
      </CardHeader>
      <CardContent className="px-0 md:px-6">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No transactions yet.</p>
        ) : (
          <>
            {/* Mobile: list */}
            <ul className="md:hidden divide-y">
              {rows.map((r) => <MobileRow key={r.id} r={r} />)}
            </ul>

            {/* Desktop: full table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => {
                    const isCredit = r.direction === 'credit';
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">
                          <span className="inline-flex items-center gap-2">
                            <CategoryIcon name={r.category?.icon} size="sm" />
                            <span>{r.category?.name ?? '—'}</span>
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{r.description || '—'}</TableCell>
                        <TableCell className="text-muted-foreground">{r.account?.name ?? '—'}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(r.occurred_at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}
                        </TableCell>
                        <TableCell className={isCredit ? 'text-right text-emerald-400 tabular-nums' : 'text-right tabular-nums'}>
                          {isCredit ? '+' : '−'} {formatCentsAsMyr(r.amount_cents)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
