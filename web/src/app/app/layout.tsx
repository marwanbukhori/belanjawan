import { redirect } from 'next/navigation';
import { getCurrentHousehold } from '@/lib/households/queries';
import { createClient } from '@/lib/supabase/server';
import { AppSidebar } from '@/components/app-sidebar';
import { BottomNav } from '@/components/shell/bottom-nav';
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
      <div className="hidden md:contents">
        <AppSidebar householdName={household.name} userEmail={userEmail} />
      </div>
      <SidebarInset>
        <div className="pb-24 md:pb-0 overflow-x-clip">{children}</div>
      </SidebarInset>
      <BottomNav userEmail={userEmail} householdName={household.name} />
    </SidebarProvider>
  );
}
