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

  return (
    <nav
      aria-label="Primary"
      className={cn(
        'md:hidden fixed inset-x-0 bottom-0 z-40',
        'border-t border-border bg-background/95 backdrop-blur',
        'pb-[env(safe-area-inset-bottom)]',
      )}
    >
      <div className="grid grid-cols-5 items-end">
        {primary.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-2.5 text-xs',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              <item.icon className="size-5" strokeWidth={2} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}

        {/* Snap — center prominent FAB */}
        <div className="flex items-start justify-center -mt-5">
          <Link
            href="/app/receipts/new"
            aria-label="Snap a receipt"
            className={cn(
              'flex size-12 items-center justify-center rounded-full',
              'bg-primary text-primary-foreground shadow-lg shadow-black/30',
              'ring-4 ring-background',
              snapActive && 'ring-primary/30',
            )}
          >
            <Camera className="size-5" strokeWidth={2.25} />
          </Link>
        </div>

        {trailing.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-2.5 text-xs',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              <item.icon className="size-5" strokeWidth={2} />
              <span className="text-[10px] font-medium">{item.label}</span>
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
