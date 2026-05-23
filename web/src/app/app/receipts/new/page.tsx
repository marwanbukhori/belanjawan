import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { NewReceiptFlow } from '@/components/receipts/new-receipt-flow';

export const dynamic = 'force-dynamic';

export default async function NewReceiptPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);

  return (
    <main className="p-4 md:p-6 space-y-4 max-w-2xl">
      <h1 className="text-2xl font-semibold">Snap a receipt</h1>
      <NewReceiptFlow accounts={accounts as never} categories={categories as never} />
    </main>
  );
}
