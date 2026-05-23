import { listTransactionsForCurrentHousehold } from '@/lib/transactions/queries';
import { TxnList } from '@/components/txn/txn-list';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function TransactionsPage() {
  const rows = await listTransactionsForCurrentHousehold(50);
  return (
    <main>
      <PageHeader title="Transactions." />
      <div className="px-6 md:px-10 py-6 md:py-12">
        <div className="rounded-3xl bg-surface-soft overflow-hidden">
          <TxnList rows={rows} />
        </div>
      </div>
    </main>
  );
}
