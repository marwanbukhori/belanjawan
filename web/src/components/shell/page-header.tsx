'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Apple-style sticky page header.
 *
 * - Transparent at scroll position 0 (blends with the page; no visible bar).
 * - Bronze-tinted frosted glass with hairline border + shadow once scrolled.
 * - Uses a 1px sentinel above the header + IntersectionObserver to detect
 *   the transition — cheaper and smoother than a scroll listener.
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
  const [scrolled, setScrolled] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting),
      { rootMargin: '0px', threshold: [1] },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  return (
    <>
      {/* 1px sentinel — when this leaves the viewport, the header tints. */}
      <div ref={sentinelRef} aria-hidden className="h-px w-full -mb-px" />

      <div
        className={cn(
          'sticky top-0 z-30',
          'transition-[background-color,backdrop-filter,border-color,box-shadow] duration-300 ease-[var(--ease-apple)]',
          scrolled
            ? [
                'bg-[color:var(--bronze-50)]/72 dark:bg-[color:var(--bronze-900)]/60',
                'backdrop-blur-xl backdrop-saturate-150',
                'border-b border-[color:var(--bronze-200)]/60 dark:border-[color:var(--bronze-800)]/50',
                'shadow-[0_1px_12px_-6px_rgba(28,22,16,0.08)]',
              ]
            : [
                'bg-transparent backdrop-blur-0 backdrop-saturate-100',
                'border-b border-transparent',
                'shadow-none',
              ],
          className,
        )}
      >
        {/* Top "gleam" highlight — only visible when tinted */}
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 top-0 h-px',
            'bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/15',
            'transition-opacity duration-300',
            scrolled ? 'opacity-100' : 'opacity-0',
          )}
        />

        <div className="relative px-6 md:px-10 py-3 md:py-4 flex items-center justify-between gap-3">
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
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      </div>
    </>
  );
}
