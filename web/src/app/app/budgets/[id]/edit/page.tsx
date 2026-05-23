import { notFound } from 'next/navigation';
import { listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { listHouseholdMembers } from '@/lib/households/queries';
import { getBudget } from '@/lib/budgets/queries';
import { deleteBudgetAction } from '@/lib/budgets/actions';
import { BudgetForm } from '@/components/budgets/budget-form';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function EditBudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [budget, categories, members] = await Promise.all([
    getBudget(id).catch(() => null),
    listCategoriesForCurrentHousehold(),
    listHouseholdMembers(),
  ]);
  if (!budget) notFound();

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-md">
      <h1 className="text-2xl font-semibold">Edit budget</h1>

      <BudgetForm
        categories={categories as never}
        members={members}
        initial={{
          id: budget.id,
          amount_cents: budget.amount_cents,
          period_unit: budget.period_unit as 'month' | 'year',
          category_id: budget.category_id,
          member_id: budget.member_id,
        }}
      />

      <form
        action={async () => {
          'use server';
          const { redirect } = await import('next/navigation');
          await deleteBudgetAction(id);
          redirect('/app/budgets');
        }}
      >
        <Button type="submit" variant="destructive">Delete budget</Button>
      </form>
    </main>
  );
}
