'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Repeat,
  Receipt,
  Wallet,
  Settings2,
  Sun,
  Moon,
  Monitor,
  Gem,
  LogOutIcon,
  MoreHorizontal,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { signOutAction } from '@/lib/auth/sign-out-action';

const moreLinks = [
  { href: '/app/recurring', label: 'Recurring', icon: Repeat },
  { href: '/app/receipts', label: 'Receipts', icon: Receipt },
  { href: '/app/accounts', label: 'Accounts', icon: Wallet },
  { href: '/app/faq', label: 'Help & FAQ', icon: HelpCircle },
  { href: '/app/settings', label: 'Settings', icon: Settings2 },
];

const themeOptions = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'bronze', label: 'Bronze', icon: Gem },
  { value: 'system', label: 'Auto', icon: Monitor },
] as const;

function getInitials(email: string): string {
  const parts = email.split('@')[0].split(/[._-]/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function getDisplayNameFromEmail(email: string): string {
  const local = email.split('@')[0];
  const first = local.split(/[._-]/)[0] ?? local;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function MobileMoreSheet({
  userEmail,
  householdName,
}: {
  userEmail: string;
  householdName: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const currentTheme = theme ?? 'system';
  const initials = getInitials(userEmail);
  const displayName = getDisplayNameFromEmail(userEmail);
  const onMoreActive = moreLinks.some((l) => pathname === l.href || pathname.startsWith(l.href + '/'));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex flex-col items-center justify-center gap-1 py-2.5 text-xs',
            onMoreActive
              ? 'text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)]'
              : 'text-[color:var(--bronze-600)]/70 dark:text-[color:var(--bronze-300)]/60',
          )}
        >
          <MoreHorizontal className="size-5" strokeWidth={2} />
          <span className="text-[10px] font-medium tracking-wide">More</span>
        </button>
      </SheetTrigger>

      <SheetContent
        side="bottom"
        className={cn(
          'h-auto px-0 pt-2 pb-6 gap-0 rounded-t-3xl',
          'bg-background border-t border-[color:var(--bronze-200)]/40 dark:border-[color:var(--bronze-800)]/40',
          // Hide default close X (we'll let users swipe/tap-out to dismiss)
          '[&>button.absolute]:hidden',
        )}
      >
        {/* iOS-style drag handle */}
        <div className="mx-auto mt-1 h-1 w-10 rounded-full bg-[color:var(--bronze-300)]/40 dark:bg-[color:var(--bronze-500)]/30" aria-hidden />

        <SheetTitle className="sr-only">More options</SheetTitle>
        <SheetDescription className="sr-only">
          Navigation, theme, and sign out for {displayName}.
        </SheetDescription>

        {/* Profile */}
        <div className="px-6 pt-5 pb-5">
          <div className="flex items-center gap-4">
            <div className="relative flex size-12 items-center justify-center rounded-full bg-[color:var(--bronze-500)] text-white text-sm font-semibold ring-1 ring-[color:var(--bronze-300)]/40 shadow-[0_4px_12px_-4px_rgba(163,133,102,0.45)]">
              {initials || displayName.charAt(0) || '·'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold tracking-tight truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{userEmail}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground/80 truncate">
                Household · <span className="text-foreground/80">{householdName}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Navigation list (iOS Settings style) */}
        <div className="px-4">
          <nav className="rounded-2xl bg-surface-soft overflow-hidden">
            <ul className="divide-y divide-foreground/[0.06]">
              {moreLinks.map((l) => {
                const active = pathname === l.href || pathname.startsWith(l.href + '/');
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center justify-between gap-3 px-4 py-3.5 transition-colors',
                        active ? 'text-foreground' : 'text-foreground/90 active:bg-foreground/[0.04]',
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            'flex size-8 items-center justify-center rounded-lg',
                            'bg-white text-[color:var(--bronze-700)] dark:bg-foreground/10 dark:text-[color:var(--bronze-300)]',
                          )}
                        >
                          <l.icon className="size-[18px]" strokeWidth={2} />
                        </span>
                        <span className="text-[15px] font-medium">{l.label}</span>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground" strokeWidth={2} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Theme picker — compact 4-up pills */}
        <div className="px-4 pt-5">
          <p className="px-2 mb-2 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
            Theme
          </p>
          <div className="grid grid-cols-4 gap-2">
            {themeOptions.map((opt) => {
              const active = currentTheme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 transition-all duration-200',
                    'active:scale-[0.96]',
                    active
                      ? 'bg-[color:var(--bronze-500)] text-white shadow-[0_4px_12px_-4px_rgba(163,133,102,0.4)]'
                      : 'bg-surface-soft text-foreground/80 hover:text-foreground',
                  )}
                  aria-pressed={active}
                >
                  <opt.icon className="size-4" strokeWidth={2} />
                  <span className="text-[11px] font-medium">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sign out */}
        <div className="px-4 pt-4">
          <form action={signOutAction}>
            <button
              type="submit"
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-2xl py-3.5',
                'bg-surface-soft text-destructive font-medium',
                'transition-all duration-200 active:scale-[0.98] active:bg-destructive/10',
              )}
            >
              <LogOutIcon className="size-4" strokeWidth={2} />
              Sign out
            </button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
