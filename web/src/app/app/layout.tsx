import { redirect } from 'next/navigation';
import { getCurrentHousehold } from '@/lib/households/queries';
import { createClient } from '@/lib/supabase/server';
import { AppSidebar } from '@/components/app-sidebar';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const household = await getCurrentHousehold();
  if (!household) redirect('/onboarding');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userEmail = user?.email ?? '';

  return (
    <SidebarProvider>
      <AppSidebar householdName={household.name} userEmail={userEmail} />
      <SidebarInset>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
