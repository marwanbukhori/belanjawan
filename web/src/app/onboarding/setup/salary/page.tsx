import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/shell/page-header';
import { SectionHeader } from '@/components/dashboard/section-header';
import { WizardProgress } from '@/components/onboarding/wizard-progress';
import { SalaryForm } from '@/components/onboarding/salary-form';

export default async function OnboardingSalaryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // Default payday to today's day-of-month (server-side UTC date)
  const defaultPayday = new Date().getUTCDate();

  return (
    <main>
      <PageHeader title="Set up your salary." />
      <div className="px-6 md:px-10 py-6 md:py-12 max-w-3xl mx-auto space-y-8">
        <WizardProgress step={1} total={2} />
        <SectionHeader
          title="Salary."
          subtitle="We'll auto-credit this each month so your dashboard shows accurate cashflow."
        />
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 max-w-md">
          <SalaryForm defaultPayday={defaultPayday} />
        </div>
        <p className="text-xs text-muted-foreground">
          You can edit, pause, or delete this anytime under <span className="font-medium text-foreground/80">Recurring</span> in the sidebar.
        </p>
      </div>
    </main>
  );
}
