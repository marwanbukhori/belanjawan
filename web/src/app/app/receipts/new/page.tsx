import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { NewReceiptFlow } from '@/components/receipts/new-receipt-flow';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function NewReceiptPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);

  return (
    <main>
      <PageHeader title="Snap a receipt." />
      <div className="px-6 md:px-10 py-6 md:py-12">
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 max-w-2xl">
          <NewReceiptFlow accounts={accounts as never} categories={categories as never} />
        </div>
      </div>
    </main>
  );
}
