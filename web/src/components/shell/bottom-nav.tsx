'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ArrowLeftRight, Camera, Target } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MobileMoreSheet } from './mobile-more-sheet';

const primary = [
  { href: '/app', label: 'Home', icon: LayoutDashboard, match: (p: string) => p === '/app' },
  { href: '/app/transactions', label: 'Txns', icon: ArrowLeftRight, match: (p: string) => p.startsWith('/app/transactions') },
];

const trailing = [
  { href: '/app/budgets', label: 'Budgets', icon: Target, match: (p: string) => p.startsWith('/app/budgets') },
];

export function BottomNav({
  userEmail,
  householdName,
}: {
  userEmail: string;
  householdName: string;
}) {
  const pathname = usePathname();
  const snapActive = pathname.startsWith('/app/receipts');

  const tabBase =
    'flex flex-col items-center justify-center gap-1 py-2.5 text-xs transition-colors duration-200';
  const tabActive = 'text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)]';
  const tabIdle = 'text-[color:var(--bronze-600)]/70 dark:text-[color:var(--bronze-300)]/60';

  return (
    <nav
      aria-label="Primary"
      className={cn(
        'md:hidden fixed inset-x-0 bottom-0 z-40',
        // Bronze-tinted frosted glass — Apple-style: blur + saturate + low-alpha tint
        'bg-[color:var(--bronze-50)]/70 dark:bg-[color:var(--bronze-900)]/60',
        'backdrop-blur-xl backdrop-saturate-150',
        'border-t border-[color:var(--bronze-200)]/70 dark:border-[color:var(--bronze-800)]/60',
        'pb-[env(safe-area-inset-bottom)]',
        'shadow-[0_-6px_24px_-12px_rgba(28,22,16,0.12)]',
      )}
    >
      {/* Inner top highlight — adds the "glass" gleam */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/15"
      />

      <div className="relative grid grid-cols-5 items-end">
        {primary.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(tabBase, active ? tabActive : tabIdle)}
            >
              <item.icon className="size-5" strokeWidth={2} />
              <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
            </Link>
          );
        })}

        {/* Snap — bronze FAB sitting above the bar */}
        <div className="flex items-start justify-center -mt-5">
          <Link
            href="/app/receipts/new"
            aria-label="Snap a receipt"
            className={cn(
              'relative flex size-14 items-center justify-center rounded-full',
              'bg-[color:var(--bronze-500)] text-white',
              // Bronze glow shadow — matches the theme
              'shadow-[0_10px_24px_-8px_rgba(163,133,102,0.7),0_4px_12px_-4px_rgba(28,22,16,0.18)]',
              'ring-[6px] ring-[color:var(--bronze-50)]/80 dark:ring-[color:var(--bronze-900)]/70',
              // Press / hover micro-interaction
              'transition-transform duration-300 ease-[var(--ease-spring)]',
              'hover:scale-105 active:scale-95',
              snapActive && 'animate-bronze-pulse',
            )}
          >
            {/* Inner top sheen — subtle Apple-style highlight */}
            <span aria-hidden className="absolute inset-0 rounded-full btn-primary-shine pointer-events-none" />
            <Camera className="relative size-6" strokeWidth={2.25} />
          </Link>
        </div>

        {trailing.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(tabBase, active ? tabActive : tabIdle)}
            >
              <item.icon className="size-5" strokeWidth={2} />
              <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
            </Link>
          );
        })}

        <div className="flex justify-center py-2.5">
          <MobileMoreSheet userEmail={userEmail} householdName={householdName} />
        </div>
      </div>
    </nav>
  );
}
