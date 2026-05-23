import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCentsAsMyr } from '@/lib/money';
import { listTransactionsForCurrentHousehold } from '@/lib/transactions/queries';

export async function RecentTransactionsCard() {
  const rows = await listTransactionsForCurrentHousehold(8);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Recent activity</CardTitle>
        <Link href="/app/transactions" className="text-sm underline text-muted-foreground">See all</Link>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No transactions yet.</p>
        ) : (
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
                        <span>{r.category?.icon ?? '💸'}</span>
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
        )}
      </CardContent>
    </Card>
  );
}
