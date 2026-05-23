import { listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { listHouseholdMembers } from '@/lib/households/queries';
import { BudgetForm } from '@/components/budgets/budget-form';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function NewBudgetPage() {
  const [categories, members] = await Promise.all([
    listCategoriesForCurrentHousehold(),
    listHouseholdMembers(),
  ]);

  return (
    <main>
      <PageHeader title="New budget." />
      <div className="px-6 md:px-10 py-6 md:py-12">
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 max-w-md">
          <BudgetForm categories={categories as never} members={members} />
        </div>
      </div>
    </main>
  );
}
