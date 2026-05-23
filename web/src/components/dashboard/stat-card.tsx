import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCentsAsMyr } from '@/lib/money';

type Tone = 'brand' | 'positive' | 'negative' | 'neutral';

const toneSurface: Record<Tone, string> = {
  brand:    'bg-[radial-gradient(circle_at_top_right,_var(--bronze-100),_white_55%)] dark:bg-[radial-gradient(circle_at_top_right,_rgba(184,152,118,0.18),_var(--card)_55%)]',
  positive: 'bg-[radial-gradient(circle_at_top_right,_#dcfce7,_white_60%)] dark:bg-[radial-gradient(circle_at_top_right,_rgba(34,197,94,0.10),_var(--card)_55%)]',
  negative: 'bg-[radial-gradient(circle_at_top_right,_#fde2dd,_white_60%)] dark:bg-[radial-gradient(circle_at_top_right,_rgba(216,116,106,0.12),_var(--card)_55%)]',
  neutral:  'bg-card',
};

const toneIconWrap: Record<Tone, string> = {
  brand:    'bg-white/70 backdrop-blur-md text-[color:var(--bronze-700)] ring-1 ring-[color:var(--bronze-200)] dark:bg-white/5 dark:text-[color:var(--bronze-300)] dark:ring-white/10',
  positive: 'bg-white/70 backdrop-blur-md text-emerald-700 ring-1 ring-emerald-200 dark:bg-white/5 dark:text-emerald-300 dark:ring-emerald-500/20',
  negative: 'bg-white/70 backdrop-blur-md text-red-700 ring-1 ring-red-200 dark:bg-white/5 dark:text-red-300 dark:ring-red-500/20',
  neutral:  'bg-muted text-muted-foreground ring-1 ring-border',
};

const toneAmount: Record<Tone, string> = {
  brand:    'text-foreground',
  positive: 'text-emerald-700 dark:text-emerald-300',
  negative: 'text-red-700 dark:text-red-300',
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
    <div
      className={cn(
        'group relative overflow-hidden',
        'rounded-2xl border border-border/60',
        'shadow-elev-1 transition-all duration-300 ease-[var(--ease-apple)]',
        'hover:shadow-elev-3 hover:-translate-y-1 hover:border-[color:var(--bronze-300)]',
        toneSurface[tone],
      )}
    >
      {/* Soft bronze sheen that fades in on hover — Apple-style depth */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -top-12 -right-12 size-48 rounded-full',
          'bg-[color:var(--bronze-400)] opacity-0 blur-3xl',
          'transition-opacity duration-500 ease-[var(--ease-apple)]',
          tone === 'brand' && 'group-hover:opacity-[0.10]',
        )}
      />

      {/* Top inner highlight — subtle, like Apple buttons */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/15"
      />

      <div className="relative p-5 md:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {label}
          </p>
          {Icon && (
            <div
              className={cn(
                'flex size-10 items-center justify-center rounded-xl shrink-0',
                'transition-all duration-300 ease-[var(--ease-apple)]',
                'group-hover:scale-110 group-hover:-rotate-3',
                toneIconWrap[tone],
              )}
            >
              <Icon className="size-[18px]" strokeWidth={2} />
            </div>
          )}
        </div>

        <p
          className={cn(
            'text-[28px] md:text-[32px] font-semibold tabular-nums',
            'tracking-[-0.025em] leading-none',
            toneAmount[tone],
          )}
        >
          {formatCentsAsMyr(cents)}
        </p>

        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
