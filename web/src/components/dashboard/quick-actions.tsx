import Link from 'next/link';
import { Camera, Plus, Repeat, Target } from 'lucide-react';
import { cn } from '@/lib/utils';

const actions = [
  {
    href: '/app/transactions/new',
    label: 'Add transaction',
    hint: 'Manual entry',
    icon: Plus,
    accent: 'bronze',
  },
  {
    href: '/app/receipts/new',
    label: 'Snap receipt',
    hint: 'Camera or upload',
    icon: Camera,
    accent: 'bronze',
  },
  {
    href: '/app/recurring/new',
    label: 'New recurring',
    hint: 'Salary, bills',
    icon: Repeat,
    accent: 'bronze',
  },
  {
    href: '/app/budgets/new',
    label: 'New budget',
    hint: 'Set a cap',
    icon: Target,
    accent: 'bronze',
  },
] as const;

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      {actions.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className={cn(
            'group relative overflow-hidden rounded-2xl border border-border/60',
            'bg-card shadow-elev-1 transition-all duration-300 ease-[var(--ease-apple)]',
            'hover:shadow-elev-3 hover:-translate-y-0.5 hover:border-[color:var(--bronze-300)]',
            'active:scale-[0.98]',
          )}
        >
          {/* Hover gradient wash */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 bg-gradient-to-br from-[color:var(--bronze-100)]/40 to-transparent transition-opacity duration-300 group-hover:opacity-100"
          />
          {/* Top highlight */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/15"
          />

          <div className="relative p-4 md:p-5 space-y-4">
            <div className="flex size-11 items-center justify-center rounded-xl bg-[color:var(--bronze-50)] text-[color:var(--bronze-700)] ring-1 ring-[color:var(--bronze-200)] dark:bg-white/5 dark:text-[color:var(--bronze-300)] dark:ring-white/10 transition-transform duration-300 ease-[var(--ease-apple)] group-hover:scale-110 group-hover:-rotate-3">
              <a.icon className="size-5" strokeWidth={2} />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold tracking-tight">{a.label}</p>
              <p className="text-xs text-muted-foreground">{a.hint}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
