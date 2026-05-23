import { listAccountsForCurrentHousehold } from '@/lib/transactions/queries';
import { formatCentsAsMyr } from '@/lib/money';

export const dynamic = 'force-dynamic';

export default async function AccountsPage() {
  const accounts = await listAccountsForCurrentHousehold();
  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Accounts</h1>
      {accounts.length === 0 ? (
        <p className="text-muted-foreground">No accounts yet.</p>
      ) : (
        <ul className="divide-y border rounded-md">
          {accounts.map((a) => (
            <li key={a.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium">{a.name}</p>
                <p className="text-xs text-muted-foreground uppercase">{a.kind}</p>
              </div>
              <p className="font-medium">{formatCentsAsMyr(a.current_balance_cents)}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">
        Account management (add / edit / delete) ships in v0.2.
      </p>
    </main>
  );
}
