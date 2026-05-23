import Link from 'next/link';
import { listOrphanReceipts } from '@/lib/receipts/queries';
import { ReceiptCard } from '@/components/receipts/receipt-card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function ReceiptsPage() {
  const receipts = await listOrphanReceipts();
  return (
    <main>
      <PageHeader
        title="Receipts."
        actions={
          <Button asChild className="rounded-full" size="sm">
            <Link href="/app/receipts/new">Snap</Link>
          </Button>
        }
      />

      <div className="px-6 md:px-10 py-6 md:py-12">
        {receipts.length === 0 ? (
          <div className="rounded-3xl bg-surface-soft text-center text-muted-foreground py-16 px-6">
            <p>No orphan receipts.</p>
            <p className="text-sm mt-1">Receipts you save without a transaction land here.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {receipts.map((r) => <ReceiptCard key={r.id} r={r} />)}
          </div>
        )}
      </div>
    </main>
  );
}
