import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { TxnForm } from '@/components/txn/txn-form';

export const dynamic = 'force-dynamic';

export default async function NewTransactionPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);

  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">New transaction</h1>
      <TxnForm accounts={accounts} categories={categories} />
    </main>
  );
}
