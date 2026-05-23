import { type ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function SectionHeader({
  title,
  subtitle,
  link,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  link?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn('mb-4 md:mb-5', className)}>
      <h2 className="text-xl md:text-2xl font-semibold tracking-[-0.025em] text-foreground">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      )}
      {link && (
        <Link
          href={link.href}
          className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] hover:underline"
        >
          {link.label} <span aria-hidden>›</span>
        </Link>
      )}
    </div>
  );
}
