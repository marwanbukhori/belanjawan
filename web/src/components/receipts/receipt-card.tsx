import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ReceiptRow } from '@/lib/receipts/queries';

export function ReceiptCard({ r }: { r: ReceiptRow }) {
  return (
    <Link href={`/app/receipts/${r.id}`} className="block">
      <Card className="hover:bg-accent/40 transition-colors">
        <CardContent className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium truncate">Receipt {r.id.slice(0, 8)}</p>
            <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString('en-MY')}</p>
          </div>
          <Badge variant={r.confirmed_at ? 'default' : 'secondary'}>
            {r.confirmed_at ? 'Confirmed' : 'Orphan'}
          </Badge>
        </CardContent>
      </Card>
    </Link>
  );
}
