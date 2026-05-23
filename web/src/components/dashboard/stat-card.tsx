import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { formatCentsAsMyr } from '@/lib/money';

type Tone = 'positive' | 'negative' | 'neutral' | 'brand';

const toneIconWrap: Record<Tone, string> = {
  brand:    'bg-primary/10 text-primary',
  positive: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  negative: 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400',
  neutral:  'bg-muted text-muted-foreground',
};

const toneAmount: Record<Tone, string> = {
  brand:    'text-foreground',
  positive: 'text-emerald-700 dark:text-emerald-400',
  negative: 'text-red-600 dark:text-red-400',
  neutral:  'text-foreground',
};

export function StatCard({
  label,
  cents,
  subtitle,
  tone = 'neutral',
  icon: Icon,
}: {
  label: string;
  cents: number;
  subtitle?: string;
  tone?: Tone;
  icon?: LucideIcon;
}) {
  return (
    <Card
      className={cn(
        'group relative overflow-hidden border-border/60',
        'shadow-sm transition-all duration-200',
        'hover:shadow-md hover:-translate-y-0.5 hover:border-border',
      )}
    >
      {/* Subtle gradient that fades in on hover */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 opacity-0',
          'bg-gradient-to-br from-primary/[0.03] to-transparent',
          'transition-opacity duration-300 group-hover:opacity-100',
        )}
      />

      <CardContent className="relative p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          {Icon && (
            <div
              className={cn(
                'flex size-9 items-center justify-center rounded-lg shrink-0',
                'transition-transform duration-200 group-hover:scale-105',
                toneIconWrap[tone],
              )}
            >
              <Icon className="size-4" strokeWidth={2} />
            </div>
          )}
        </div>

        <p className={cn('text-3xl font-semibold tabular-nums tracking-tight', toneAmount[tone])}>
          {formatCentsAsMyr(cents)}
        </p>

        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}
