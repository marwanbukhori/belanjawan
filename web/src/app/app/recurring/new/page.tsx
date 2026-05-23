import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { RecurringForm } from '@/components/recurring/recurring-form';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function NewRecurringPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);
  return (
    <main>
      <PageHeader title="New recurring." />
      <div className="px-6 md:px-10 py-6 md:py-12">
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 max-w-md">
          <RecurringForm accounts={accounts as never} categories={categories as never} />
        </div>
      </div>
    </main>
  );
}
