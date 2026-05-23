import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { formatCentsAsMyr } from '@/lib/money';

export function StatCard({
  label,
  cents,
  subtitle,
  tone,
}: {
  label: string;
  cents: number;
  subtitle?: string;
  tone?: 'positive' | 'negative' | 'neutral';
}) {
  return (
    <Card>
      <CardContent className="p-4 space-y-1.5">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p
          className={cn(
            'text-2xl font-semibold tabular-nums',
            tone === 'positive' && 'text-emerald-400',
            tone === 'negative' && 'text-destructive',
          )}
        >
          {formatCentsAsMyr(cents)}
        </p>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}
