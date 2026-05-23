'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/app', label: 'Dashboard' },
  { href: '/app/transactions', label: 'Transactions' },
  { href: '/app/accounts', label: 'Accounts' },
  { href: '/app/settings', label: 'Settings' },
];

export function Sidebar({ householdName }: { householdName: string }) {
  const pathname = usePathname();
  return (
    <aside className="hidden md:flex md:flex-col w-60 border-r min-h-dvh">
      <div className="p-4 border-b">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">Household</p>
        <p className="font-medium">{householdName}</p>
      </div>
      <nav className="p-2 flex-1">
        <ul className="space-y-1">
          {items.map((it) => {
            const active = pathname === it.href || pathname.startsWith(it.href + '/');
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  className={cn(
                    'block px-3 py-2 rounded-md text-sm',
                    active ? 'bg-accent text-accent-foreground font-medium' : 'hover:bg-accent/50',
                  )}
                >
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
