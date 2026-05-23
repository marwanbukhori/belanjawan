import { cn } from '@/lib/utils';

/**
 * Luxurious horizontal divider with optional inline label.
 *
 *   Default:  ──── ◇ ────       (decorative, between top-level sections)
 *   Labeled:  Label ──── ◇       (label sits on the left, hairline + emblem trail)
 */
export function SectionDivider({ label }: { label?: string }) {
  if (label) {
    return (
      <div className="flex items-center gap-3 md:gap-4 select-none">
        <h3 className="text-sm font-medium text-muted-foreground shrink-0">{label}</h3>
        <div className="flex-1 h-px bg-gradient-to-r from-[color:var(--bronze-300)]/40 via-[color:var(--bronze-300)]/40 to-[color:var(--bronze-400)]/60 dark:from-[color:var(--bronze-500)]/30 dark:via-[color:var(--bronze-500)]/30 dark:to-[color:var(--bronze-500)]/50" />
        <span className="relative flex size-3 items-center justify-center shrink-0" aria-hidden>
          <span className="absolute inset-0 rotate-45 border border-[color:var(--bronze-500)]/70 dark:border-[color:var(--bronze-400)]/70" />
          <span className="size-1 rounded-full bg-[color:var(--bronze-500)] dark:bg-[color:var(--bronze-400)]" />
        </span>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-4 select-none')} aria-hidden>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[color:var(--bronze-300)]/40 to-[color:var(--bronze-400)]/60 dark:via-[color:var(--bronze-500)]/30 dark:to-[color:var(--bronze-500)]/50" />
      <span className="relative flex size-3 items-center justify-center">
        <span className="absolute inset-0 rotate-45 border border-[color:var(--bronze-500)]/70 dark:border-[color:var(--bronze-400)]/70" />
        <span className="size-1 rounded-full bg-[color:var(--bronze-500)] dark:bg-[color:var(--bronze-400)]" />
      </span>
      <div className="flex-1 h-px bg-gradient-to-r from-[color:var(--bronze-400)]/60 via-[color:var(--bronze-300)]/40 to-transparent dark:from-[color:var(--bronze-500)]/50 dark:via-[color:var(--bronze-500)]/30" />
    </div>
  );
}
