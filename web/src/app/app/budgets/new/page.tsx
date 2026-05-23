import { listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { listHouseholdMembers } from '@/lib/households/queries';
import { BudgetForm } from '@/components/budgets/budget-form';

export const dynamic = 'force-dynamic';

export default async function NewBudgetPage() {
  const [categories, members] = await Promise.all([
    listCategoriesForCurrentHousehold(),
    listHouseholdMembers(),
  ]);

  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">New budget</h1>
      <BudgetForm categories={categories as never} members={members} />
    </main>
  );
}
