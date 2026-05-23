import Link from 'next/link';
import { ArrowRight, CheckCircle2, CircleDot, Wallet, Repeat } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { signOutAction } from '@/lib/auth/sign-out-action';
import { getCurrentHousehold } from '@/lib/households/queries';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';
import { cn } from '@/lib/utils';
import { RenameHouseholdForm } from '@/components/settings/rename-household-form';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const household = await getCurrentHousehold();

  // Detect which wizard steps the user has already completed.
  const { data: rules } = await supabase
    .from('recurring_rules')
    .select('id, direction, active');

  const hasSalary = (rules ?? []).some((r) => r.direction === 'credit' && r.active);
  const hasCommitments = (rules ?? []).some((r) => r.direction === 'debit' && r.active);

  return (
    <main>
      <PageHeader title="Settings." />

      <div className="px-6 md:px-10 py-6 md:py-12 space-y-10 max-w-2xl">

        {/* Account */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Account</h2>
          <div className="rounded-3xl bg-surface-soft p-6 md:p-8 space-y-5">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Signed in as</p>
              <p className="font-medium">{user?.email}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Household</p>
              <p className="font-medium">{household?.name}</p>
            </div>
          </div>
        </section>

        {/* Household rename */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Household</h2>
          <div className="rounded-3xl bg-surface-soft p-6 md:p-8">
            <RenameHouseholdForm initialName={household?.name ?? ''} />
          </div>
        </section>

        {/* Setup wizard — re-enterable */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Setup</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Walk through the onboarding wizard anytime to set up or update your salary and recurring bills.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
            <SetupTile
              href="/onboarding/setup/salary"
              icon={Wallet}
              label="Salary"
              done={hasSalary}
            />
            <SetupTile
              href="/onboarding/setup/commitments"
              icon={Repeat}
              label="Recurring commitments"
              done={hasCommitments}
            />
          </div>
        </section>

        {/* Sign out */}
        <section>
          <form action={signOutAction}>
            <Button type="submit" variant="outline" className="rounded-full">
              Sign out
            </Button>
          </form>
        </section>

        {/* FAQ link */}
        <section>
          <Link
            href="/app/faq"
            className="inline-flex items-center gap-2 text-sm font-medium text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] hover:underline"
          >
            Read the FAQ <span aria-hidden>›</span>
          </Link>
        </section>
      </div>
    </main>
  );
}

function SetupTile({
  href,
  icon: Icon,
  label,
  done,
}: {
  href: string;
  icon: typeof Wallet;
  label: string;
  done: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group flex items-center justify-between gap-3 rounded-2xl p-5 transition-colors',
        'bg-surface-soft hover:bg-[color:var(--bronze-100)]/40 dark:hover:bg-[color:var(--bronze-500)]/10',
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white text-[color:var(--bronze-700)] dark:bg-foreground/10 dark:text-[color:var(--bronze-300)] shrink-0">
          <Icon className="size-5" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="font-medium truncate">{label}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
            {done ? (
              <>
                <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                Set up
              </>
            ) : (
              <>
                <CircleDot className="size-3.5 text-muted-foreground/60" />
                Not yet
              </>
            )}
          </p>
        </div>
      </div>
      <ArrowRight className="size-4 text-muted-foreground shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}
