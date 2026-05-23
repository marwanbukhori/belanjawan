import { notFound, redirect } from 'next/navigation';
import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { getRecurringRule } from '@/lib/recurring/queries';
import { deleteRecurringAction, toggleRecurringActiveAction } from '@/lib/recurring/actions';
import { RecurringForm } from '@/components/recurring/recurring-form';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function EditRecurringPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [rule, accounts, categories] = await Promise.all([
    getRecurringRule(id).catch(() => null),
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);
  if (!rule) notFound();

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-md">
      <h1 className="text-2xl font-semibold">Edit recurring rule</h1>

      <RecurringForm
        accounts={accounts as never}
        categories={categories as never}
        initial={{
          id: rule.id,
          amount_cents: rule.amount_cents,
          direction: rule.direction as 'debit' | 'credit',
          account_id: rule.account_id,
          category_id: rule.category_id,
          description: rule.description,
          cadence: rule.cadence as 'daily' | 'weekly' | 'monthly' | 'yearly',
          interval_n: rule.interval_n,
          next_run_at: rule.next_run_at,
        }}
      />

      <div className="flex gap-2 flex-wrap">
        <form
          action={async () => {
            'use server';
            await toggleRecurringActiveAction(id, !rule.active);
          }}
        >
          <Button type="submit" variant="secondary">
            {rule.active ? 'Pause rule' : 'Resume rule'}
          </Button>
        </form>

        <form
          action={async () => {
            'use server';
            await deleteRecurringAction(id);
            redirect('/app/recurring');
          }}
        >
          <Button type="submit" variant="destructive">Delete rule</Button>
        </form>
      </div>
    </main>
  );
}
