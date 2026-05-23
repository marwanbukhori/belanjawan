'use client';

import { useState, useTransition } from 'react';
import { joinHouseholdAction } from '@/lib/households/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function JoinHouseholdPage() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Join a household</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={(formData) =>
              startTransition(async () => {
                const result = await joinHouseholdAction(formData);
                if (result?.error) {
                  setError(result.error);
                  toast.error(result.error);
                }
              })
            }
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="token">Invite token</Label>
              <Input id="token" name="token" placeholder="e.g. inv_abcd1234" required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Joining…' : 'Join'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
