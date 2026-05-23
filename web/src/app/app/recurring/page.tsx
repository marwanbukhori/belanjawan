import Link from 'next/link';
import { listRecurringRules } from '@/lib/recurring/queries';
import { RecurringCard } from '@/components/recurring/recurring-card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function RecurringPage() {
  const rules = await listRecurringRules();

  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Recurring</h1>
        <Button asChild>
          <Link href="/app/recurring/new">Add</Link>
        </Button>
      </div>

      {rules.length === 0 ? (
        <div className="text-center text-muted-foreground py-12 border border-dashed rounded-md">
          <p>No recurring rules yet.</p>
          <p className="text-sm mt-1">Set up subscriptions, salary, or any predictable transaction.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rules.map((r) => <RecurringCard key={r.id} r={r} />)}
        </div>
      )}
    </main>
  );
}
