import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';

/**
 * One-time nudge shown on the dashboard when the household has no
 * recurring rules yet. Routes the user back into the onboarding wizard.
 */
export function SetupNudge() {
  return (
    <Link
      href="/onboarding/setup/salary"
      className="group block rounded-3xl bg-[color:var(--bronze-100)]/40 dark:bg-[color:var(--bronze-500)]/10 ring-1 ring-[color:var(--bronze-200)]/50 dark:ring-[color:var(--bronze-500)]/15 p-5 md:p-6 transition-colors hover:bg-[color:var(--bronze-100)]/60 dark:hover:bg-[color:var(--bronze-500)]/15"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white text-[color:var(--bronze-700)] dark:bg-foreground/10 dark:text-[color:var(--bronze-300)] shrink-0">
            <Sparkles className="size-[18px]" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="font-medium tracking-tight">Finish setting up.</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Add your salary and monthly commitments to see cashflow predictions.
            </p>
          </div>
        </div>
        <ArrowRight className="size-4 text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] shrink-0 mt-2 transition-transform duration-200 group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}
