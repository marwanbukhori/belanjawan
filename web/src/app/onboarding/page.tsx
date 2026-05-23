import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // If already a member, skip onboarding
  const { data: memberships } = await supabase
    .from('household_members')
    .select('household_id')
    .limit(1);
  if (memberships && memberships.length > 0) redirect('/app');

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome to Belanjawan</CardTitle>
          <CardDescription>
            Start a new household, or join an existing one if someone invited you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Link href="/onboarding/create" className="block w-full">
            <Button className="w-full">Create a household</Button>
          </Link>
          <Link href="/onboarding/join" className="block w-full">
            <Button variant="secondary" className="w-full">
              I have an invite
            </Button>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
