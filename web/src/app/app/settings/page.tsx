import { createClient } from '@/lib/supabase/server';
import { signOutAction } from '@/lib/auth/sign-out-action';
import { getCurrentHousehold } from '@/lib/households/queries';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const household = await getCurrentHousehold();

  return (
    <main>
      <PageHeader title="Settings." />

      <div className="px-6 md:px-10 py-6 md:py-12 space-y-6 max-w-md">
        <div className="rounded-3xl bg-surface-soft p-6 md:p-8 space-y-6">
          <section className="space-y-1">
            <p className="text-xs uppercase text-muted-foreground">Signed in as</p>
            <p>{user?.email}</p>
          </section>

          <section className="space-y-1">
            <p className="text-xs uppercase text-muted-foreground">Household</p>
            <p>{household?.name}</p>
          </section>
        </div>

        <form action={signOutAction}>
          <Button type="submit" variant="outline" className="rounded-full">Sign out</Button>
        </form>
      </div>
    </main>
  );
}
