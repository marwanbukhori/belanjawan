import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/shell/page-header';
import { SectionHeader } from '@/components/dashboard/section-header';
import { WizardProgress } from '@/components/onboarding/wizard-progress';
import { CommitmentsForm } from '@/components/onboarding/commitments-form';

export default async function OnboardingCommitmentsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // Fetch expense categories (global)
  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, icon')
    .eq('kind', 'expense')
    .is('household_id', null)
    .order('name');

  const defaultDay = new Date().getUTCDate();

  return (
    <main>
      <PageHeader title="Recurring commitments." />
      <div className="px-6 md:px-10 py-6 md:py-12 max-w-3xl mx-auto space-y-8">
        <WizardProgress step={2} total={2} />
        <SectionHeader
          title="Monthly bills."
          subtitle="Add subscriptions, rent, loan repayments — anything that comes out automatically each month."
        />
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8">
          <CommitmentsForm
            categories={categories ?? []}
            defaultDay={defaultDay}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          All of these become editable any time under <span className="font-medium text-foreground/80">Recurring</span> — pause when you cancel a subscription, tweak the amount when a bill changes.
        </p>
      </div>
    </main>
  );
}
