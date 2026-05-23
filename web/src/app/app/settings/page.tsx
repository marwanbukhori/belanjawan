import { createClient } from '@/lib/supabase/server';
import { signOutAction } from '@/lib/auth/sign-out-action';
import { getCurrentHousehold } from '@/lib/households/queries';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const household = await getCurrentHousehold();

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-md">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="space-y-1">
        <p className="text-xs uppercase text-muted-foreground">Signed in as</p>
        <p>{user?.email}</p>
      </section>

      <section className="space-y-1">
        <p className="text-xs uppercase text-muted-foreground">Household</p>
        <p>{household?.name}</p>
      </section>

      <form action={signOutAction}>
        <Button type="submit" variant="outline">Sign out</Button>
      </form>
    </main>
  );
}
