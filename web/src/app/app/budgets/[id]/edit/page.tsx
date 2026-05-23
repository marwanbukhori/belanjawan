import { notFound } from 'next/navigation';
import { listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { listHouseholdMembers } from '@/lib/households/queries';
import { getBudget } from '@/lib/budgets/queries';
import { deleteBudgetAction } from '@/lib/budgets/actions';
import { BudgetForm } from '@/components/budgets/budget-form';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';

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
    <main>
      <PageHeader title="Edit budget." />
      <div className="px-6 md:px-10 py-6 md:py-12">
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 max-w-md space-y-6">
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
            <Button type="submit" variant="destructive" className="rounded-full w-full">
              Delete budget
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
