import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import type { ReceiptRow } from '@/lib/receipts/queries';

export function ReceiptCard({ r }: { r: ReceiptRow }) {
  return (
    <Link href={`/app/receipts/${r.id}`} className="block">
      <div className="rounded-3xl bg-surface-soft p-6 flex items-center justify-between gap-3 hover:shadow-[0_2px_12px_rgba(28,22,16,0.05)] transition-shadow">
        <div className="min-w-0">
          <p className="font-medium truncate">Receipt {r.id.slice(0, 8)}</p>
          <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString('en-MY')}</p>
        </div>
        <Badge variant={r.confirmed_at ? 'default' : 'secondary'}>
          {r.confirmed_at ? 'Confirmed' : 'Orphan'}
        </Badge>
      </div>
    </Link>
  );
}
