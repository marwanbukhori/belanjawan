import Link from 'next/link';
import { Camera, Plus, Repeat, Target } from 'lucide-react';

const actions = [
  { href: '/app/transactions/new', label: 'Add transaction', hint: 'Manual entry', icon: Plus },
  { href: '/app/receipts/new', label: 'Snap receipt', hint: 'Camera or upload', icon: Camera },
  { href: '/app/recurring/new', label: 'New recurring', hint: 'Salary, bills', icon: Repeat },
  { href: '/app/budgets/new', label: 'New budget', hint: 'Set a cap', icon: Target },
];

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {actions.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className="rounded-3xl bg-surface-soft p-6 md:p-8 transition-shadow duration-300 hover:shadow-[0_2px_12px_rgba(28,22,16,0.05)]"
        >
          <a.icon className="size-6 text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)]" strokeWidth={2} />
          <p className="mt-6 text-lg font-semibold tracking-tight text-foreground">{a.label}</p>
          <p className="mt-1 text-sm text-muted-foreground">{a.hint}</p>
        </Link>
      ))}
    </div>
  );
}
