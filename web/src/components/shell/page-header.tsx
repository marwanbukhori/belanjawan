import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Apple-style sticky page header.
 * - Sticks to the top of the scrolling content area
 * - Bronze-tinted frosted glass (backdrop-blur + saturate)
 * - Hairline border + subtle top sheen
 * - Used by every app-shell page for consistency
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'sticky top-0 z-30',
        'bg-[color:var(--bronze-50)]/70 dark:bg-[color:var(--bronze-900)]/60',
        'backdrop-blur-xl backdrop-saturate-150',
        'border-b border-[color:var(--bronze-200)]/60 dark:border-[color:var(--bronze-800)]/50',
        'shadow-[0_1px_8px_-4px_rgba(28,22,16,0.05)]',
        className,
      )}
    >
      {/* Inner top sheen — the "glass gleam" */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/15"
      />

      <div className="relative px-4 md:px-6 py-3 md:py-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs md:text-sm text-muted-foreground truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </div>
  );
}
