'use client';

import { useState, useTransition } from 'react';
import { renameHouseholdAction } from '@/lib/households/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export function RenameHouseholdForm({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName);
  const [pending, startTransition] = useTransition();

  const unchanged = name.trim() === initialName.trim();

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          const result = await renameHouseholdAction(formData);
          if (result?.error) {
            toast.error(result.error);
          } else {
            toast.success('Household renamed.');
          }
        });
      }}
      className="space-y-4 max-w-sm"
    >
      <div className="space-y-2">
        <Label htmlFor="household-name">Name</Label>
        <Input
          id="household-name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={80}
          placeholder="e.g. The Bukhori Family"
        />
      </div>

      <Button
        type="submit"
        disabled={pending || unchanged || !name.trim()}
        className="rounded-full"
      >
        {pending ? 'Saving…' : 'Save'}
      </Button>
    </form>
  );
}
