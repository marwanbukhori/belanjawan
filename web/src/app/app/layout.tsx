import { redirect } from 'next/navigation';
import { getCurrentHousehold } from '@/lib/households/queries';
import { Sidebar } from '@/components/shell/sidebar';
import { BottomNav } from '@/components/shell/bottom-nav';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const household = await getCurrentHousehold();
  if (!household) redirect('/onboarding');

  return (
    <div className="flex min-h-dvh">
      <Sidebar householdName={household.name} />
      <div className="flex-1 pb-16 md:pb-0">{children}</div>
      <BottomNav />
    </div>
  );
}
