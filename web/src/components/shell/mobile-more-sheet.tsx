'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { signOutAction } from '@/lib/auth/sign-out-action';

const moreLinks = [
  { href: '/app/recurring', label: 'Recurring', icon: Repeat },
  { href: '/app/receipts', label: 'Receipts', icon: Receipt },
  { href: '/app/accounts', label: 'Accounts', icon: Wallet },
  { href: '/app/settings', label: 'Settings', icon: Settings2 },
];

function getInitials(email: string): string {
  const parts = email.split('@')[0].split(/[._-]/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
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
  const onMoreActive = moreLinks.some((l) => pathname === l.href || pathname.startsWith(l.href + '/'));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 text-xs',
            onMoreActive ? 'text-foreground' : 'text-muted-foreground',
          )}
        >
          <MoreHorizontal className="size-5" strokeWidth={2} />
          <span className="text-[10px] font-medium">More</span>
        </button>
      </SheetTrigger>

      <SheetContent side="bottom" className="h-auto rounded-t-2xl pb-8">
        <SheetHeader className="text-left">
          <div className="flex items-center gap-3 pb-1">
            <Avatar className="size-10 rounded-lg">
              <AvatarFallback className="rounded-lg text-sm">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{userEmail}</p>
              <p className="text-xs text-muted-foreground truncate">{householdName}</p>
            </div>
          </div>
          <SheetTitle className="sr-only">More options</SheetTitle>
          <SheetDescription className="sr-only">Additional navigation and settings.</SheetDescription>
        </SheetHeader>

        <Separator />

        <nav className="grid grid-cols-4 gap-2 px-4 py-3">
          {moreLinks.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + '/');
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 rounded-lg p-3 text-xs',
                  active ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50 text-muted-foreground',
                )}
              >
                <l.icon className="size-5" strokeWidth={2} />
                <span className="font-medium">{l.label}</span>
              </Link>
            );
          })}
        </nav>

        <Separator />

        <div className="px-4 py-3 space-y-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Theme</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={currentTheme === 'light' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme('light')}
              className="justify-center"
            >
              <Sun className="size-4 mr-1.5" /> Light
            </Button>
            <Button
              type="button"
              variant={currentTheme === 'dark' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme('dark')}
              className="justify-center"
            >
              <Moon className="size-4 mr-1.5" /> Dark
            </Button>
            <Button
              type="button"
              variant={currentTheme === 'bronze' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme('bronze')}
              className="justify-center"
            >
              <Gem className="size-4 mr-1.5" /> Bronze
            </Button>
            <Button
              type="button"
              variant={currentTheme === 'system' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme('system')}
              className="justify-center"
            >
              <Monitor className="size-4 mr-1.5" /> Auto
            </Button>
          </div>
        </div>

        <Separator />

        <form action={signOutAction} className="px-4 pt-3">
          <Button type="submit" variant="outline" className="w-full">
            <LogOutIcon className="size-4 mr-2" /> Sign out
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
