import Link from 'next/link';
import { MagicLinkForm } from '@/components/auth/magic-link-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SignUpPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Create your Belanjawan account</CardTitle>
          <CardDescription>Free forever. Upgrade anytime.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <MagicLinkForm mode="sign-up" />
          <p className="text-sm text-muted-foreground text-center">
            Already have an account?{' '}
            <Link href="/auth/sign-in" className="underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
