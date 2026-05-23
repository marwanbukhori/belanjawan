import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Reusable dashboard section header.
 * - Small uppercase eyebrow label (bronze-toned)
 * - Optional right-aligned actions / "see all" link
 * - Subtle bronze hairline divider below
 */
export function SectionHeader({
  title,
  hint,
  actions,
  className,
}: {
  title: ReactNode;
  hint?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-4', className)}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[color:var(--bronze-600)] dark:text-[color:var(--bronze-300)]">
            {title}
          </p>
          {hint && (
            <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
          )}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      <div className="mt-3 h-px w-full bg-gradient-to-r from-[color:var(--bronze-200)]/80 via-[color:var(--bronze-200)]/30 to-transparent dark:from-[color:var(--bronze-800)]/80 dark:via-[color:var(--bronze-800)]/30 dark:to-transparent" />
    </div>
  );
}
