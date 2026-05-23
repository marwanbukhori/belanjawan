'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * Apple-style sticky page header.
 *
 * - Transparent at scroll position 0; bronze frosted glass once scrolled.
 * - Bronze diamond emblem to the left of the title (brand anchor).
 * - Optional subtitle line (date, context).
 * - Optional avatar pill on the right.
 * - Scroll-progress bronze hairline at the bottom edge.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  avatar,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  avatar?: { initials: string; href?: string; label?: string };
  className?: string;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Tint transition via IntersectionObserver on a 1px sentinel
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

  // Scroll-progress bar — listens to window scroll, computes 0..100
  useEffect(() => {
    let rafId = 0;
    const compute = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      setProgress(pct);
    };
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(compute);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    compute();
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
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
                // Faint bronze hairline at rest so the header still reads
                // as a separate region from the content below
                'border-b border-[color:var(--bronze-200)]/40 dark:border-[color:var(--bronze-800)]/40',
                'shadow-none',
              ],
          className,
        )}
      >
        {/* Top gleam highlight — only visible when tinted */}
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
          {/* Emblem + title */}
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden
              className="relative flex size-3.5 items-center justify-center shrink-0"
            >
              <span className="absolute inset-0 rotate-45 border-[1.5px] border-[color:var(--bronze-500)]/80 dark:border-[color:var(--bronze-400)]/80" />
              <span className="size-1 rounded-full bg-[color:var(--bronze-500)] dark:bg-[color:var(--bronze-400)]" />
            </span>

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
          </div>

          {/* Right side: actions and/or avatar */}
          {(actions || avatar) && (
            <div className="flex items-center gap-2 shrink-0">
              {actions}
              {avatar && (
                <Link
                  href={avatar.href ?? '/app/settings'}
                  aria-label={avatar.label ?? 'Account'}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full',
                    'bg-[color:var(--bronze-500)] text-white text-xs font-semibold',
                    'ring-1 ring-[color:var(--bronze-400)]/30',
                    'shadow-[0_4px_12px_-4px_rgba(163,133,102,0.45)]',
                    'transition-all duration-200 ease-[var(--ease-apple)]',
                    'hover:shadow-[0_6px_16px_-4px_rgba(163,133,102,0.6)] hover:scale-105',
                  )}
                >
                  {avatar.initials}
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Scroll progress hairline at the bottom edge */}
        <div className="absolute inset-x-0 bottom-0 h-px overflow-hidden pointer-events-none">
          <div
            className={cn(
              'h-full w-full origin-left',
              'bg-gradient-to-r from-[color:var(--bronze-500)] via-[color:var(--bronze-400)] to-[color:var(--bronze-300)]',
              'transition-[opacity] duration-300',
              progress > 0.5 ? 'opacity-90' : 'opacity-0',
            )}
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>
    </>
  );
}
