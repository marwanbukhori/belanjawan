import Link from 'next/link';
import { MagicLinkForm } from '@/components/auth/magic-link-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SignInPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>We&rsquo;ll email you a magic link.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <MagicLinkForm mode="sign-in" />
          <p className="text-sm text-muted-foreground text-center">
            New here?{' '}
            <Link href="/auth/sign-up" className="underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
