import { listAccountsForCurrentHousehold } from '@/lib/transactions/queries';
import { formatCentsAsMyr } from '@/lib/money';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function AccountsPage() {
  const accounts = await listAccountsForCurrentHousehold();
  return (
    <main>
      <PageHeader title="Accounts." />
      <div className="px-6 md:px-10 py-6 md:py-12 space-y-6">
        {accounts.length === 0 ? (
          <div className="rounded-3xl bg-surface-soft text-center text-muted-foreground py-16 px-6">
            <p>No accounts yet.</p>
          </div>
        ) : (
          <div className="rounded-3xl bg-surface-soft overflow-hidden">
            <ul className="divide-y divide-border/50">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-muted-foreground uppercase">{a.kind}</p>
                  </div>
                  <p className="font-medium">{formatCentsAsMyr(a.current_balance_cents)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-sm text-muted-foreground px-1">
          Account management (add / edit / delete) ships in v0.2.
        </p>
      </div>
    </main>
  );
}
