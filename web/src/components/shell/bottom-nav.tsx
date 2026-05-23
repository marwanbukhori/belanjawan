'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/app', label: 'Home' },
  { href: '/app/transactions', label: 'Txns' },
  { href: '/app/accounts', label: 'Accounts' },
  { href: '/app/settings', label: 'More' },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="md:hidden fixed inset-x-0 bottom-0 border-t bg-background z-50">
      <ul className="grid grid-cols-4">
        {items.map((it) => {
          const active = pathname === it.href || pathname.startsWith(it.href + '/');
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                className={cn(
                  'flex items-center justify-center py-3 text-sm',
                  active ? 'text-foreground font-medium' : 'text-muted-foreground',
                )}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
