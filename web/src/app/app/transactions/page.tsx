import Link from 'next/link';
import { listTransactionsForCurrentHousehold } from '@/lib/transactions/queries';
import { TxnList } from '@/components/txn/txn-list';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function TransactionsPage() {
  const rows = await listTransactionsForCurrentHousehold(50);
  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Transactions</h1>
        <Link href="/app/transactions/new">
          <Button>Add</Button>
        </Link>
      </div>
      <TxnList rows={rows} />
    </main>
  );
}
