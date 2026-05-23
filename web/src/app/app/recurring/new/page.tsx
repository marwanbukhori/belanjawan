import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { RecurringForm } from '@/components/recurring/recurring-form';

export const dynamic = 'force-dynamic';

export default async function NewRecurringPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);
  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">New recurring rule</h1>
      <RecurringForm accounts={accounts as never} categories={categories as never} />
    </main>
  );
}
