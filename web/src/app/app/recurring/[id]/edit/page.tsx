import { notFound, redirect } from 'next/navigation';
import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { getRecurringRule } from '@/lib/recurring/queries';
import { deleteRecurringAction, toggleRecurringActiveAction } from '@/lib/recurring/actions';
import { RecurringForm } from '@/components/recurring/recurring-form';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';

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
    <main>
      <PageHeader title="Edit recurring." />
      <div className="px-6 md:px-10 py-6 md:py-12">
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 max-w-md space-y-6">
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

          <div className="flex gap-3 flex-wrap">
            <form
              action={async () => {
                'use server';
                await toggleRecurringActiveAction(id, !rule.active);
              }}
            >
              <Button type="submit" variant="secondary" className="rounded-full">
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
              <Button type="submit" variant="destructive" className="rounded-full">
                Delete rule
              </Button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
