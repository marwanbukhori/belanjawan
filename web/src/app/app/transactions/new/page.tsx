import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { TxnForm } from '@/components/txn/txn-form';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function NewTransactionPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);

  return (
    <main>
      <PageHeader title="New transaction." />
      <div className="px-6 md:px-10 py-6 md:py-12">
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 max-w-xl">
          <TxnForm accounts={accounts} categories={categories} />
        </div>
      </div>
    </main>
  );
}
