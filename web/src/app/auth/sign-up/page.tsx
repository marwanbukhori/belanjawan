import Link from 'next/link';
import { PasswordAuthForm } from '@/components/auth/password-auth-form';
import { Logo } from '@/components/brand/logo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SignUpPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Sign up</CardTitle>
            <CardDescription>Create your free account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <PasswordAuthForm mode="sign-up" />
            <p className="text-sm text-muted-foreground text-center">
              Already have an account?{' '}
              <Link href="/auth/sign-in" className="underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
