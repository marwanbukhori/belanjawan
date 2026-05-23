import Link from 'next/link';
import { listRecurringRules } from '@/lib/recurring/queries';
import { RecurringCard } from '@/components/recurring/recurring-card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function RecurringPage() {
  const rules = await listRecurringRules();

  return (
    <main>
      <PageHeader
        title="Recurring."
        actions={
          <Button asChild className="rounded-full" size="sm">
            <Link href="/app/recurring/new">Add</Link>
          </Button>
        }
      />

      <div className="px-6 md:px-10 py-6 md:py-12">
        {rules.length === 0 ? (
          <div className="rounded-3xl bg-surface-soft text-center text-muted-foreground py-16 px-6">
            <p>No recurring rules yet.</p>
            <p className="text-sm mt-1">Set up subscriptions, salary, or any predictable transaction.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {rules.map((r) => <RecurringCard key={r.id} r={r} />)}
          </div>
        )}
      </div>
    </main>
  );
}
