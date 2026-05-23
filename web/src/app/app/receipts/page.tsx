import Link from 'next/link';
import { listOrphanReceipts } from '@/lib/receipts/queries';
import { ReceiptCard } from '@/components/receipts/receipt-card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function ReceiptsPage() {
  const receipts = await listOrphanReceipts();
  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <Button asChild>
          <Link href="/app/receipts/new">Snap</Link>
        </Button>
      </div>

      {receipts.length === 0 ? (
        <div className="text-center text-muted-foreground py-12 border border-dashed rounded-md">
          <p>No orphan receipts.</p>
          <p className="text-sm mt-1">Receipts you save without a transaction land here.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {receipts.map((r) => <ReceiptCard key={r.id} r={r} />)}
        </div>
      )}
    </main>
  );
}
