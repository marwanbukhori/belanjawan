'use client';

import { useEffect, useState, useTransition } from 'react';
import { useParams } from 'next/navigation';
import { joinHouseholdAction } from '@/lib/households/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function JoinByTokenPage() {
  const { token } = useParams<{ token: string }>();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Join household · Belanjawan';
  }, []);

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Confirm join</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Token: <code>{token}</code></p>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <form
            action={(formData) => {
              formData.set('token', token);
              startTransition(async () => {
                const result = await joinHouseholdAction(formData);
                if (result?.error) {
                  setError(result.error);
                  toast.error(result.error);
                }
              });
            }}
          >
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Joining…' : 'Accept invite'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
