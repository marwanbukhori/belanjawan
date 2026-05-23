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
    <div className={cn('mb-6 md:mb-8', className)}>
      <h2 className="text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-foreground">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-2 text-base md:text-lg text-muted-foreground">{subtitle}</p>
      )}
      {link && (
        <Link
          href={link.href}
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] hover:underline"
        >
          {link.label} <span aria-hidden>›</span>
        </Link>
      )}
    </div>
  );
}
