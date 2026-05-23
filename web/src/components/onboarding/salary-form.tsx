'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { createOnboardingSalaryAction } from '@/lib/onboarding/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function SalaryForm({ defaultPayday }: { defaultPayday: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      action={(formData) => {
        setError(null);
        startTransition(async () => {
          const result = await createOnboardingSalaryAction(formData);
          if (result?.error) {
            setError(result.error);
            toast.error(result.error);
          }
        });
      }}
      className="space-y-5"
    >
      {/* Amount */}
      <div className="space-y-2">
        <Label htmlFor="amount" className="text-sm font-medium text-foreground">
          Amount (MYR)
        </Label>
        <Input
          id="amount"
          name="amount"
          inputMode="decimal"
          placeholder="5000.00"
          required
          className="rounded-xl"
        />
      </div>

      {/* Payday */}
      <div className="space-y-2">
        <Label htmlFor="payday" className="text-sm font-medium text-foreground">
          Payday (day of month)
        </Label>
        <Input
          id="payday"
          name="payday"
          type="number"
          min={1}
          max={31}
          defaultValue={defaultPayday}
          required
          className="rounded-xl"
        />
        <p className="text-xs text-muted-foreground">Day 1–31. We'll credit your salary on this day each month.</p>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description" className="text-sm font-medium text-foreground">
          Description
        </Label>
        <Input
          id="description"
          name="description"
          defaultValue="Salary"
          required
          className="rounded-xl"
        />
      </div>

      {/* Frequency — static display */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-foreground">Frequency</Label>
        <div
          className={cn(
            'flex items-center h-10 px-3 rounded-xl',
            'bg-foreground/[0.04] border border-foreground/[0.08]',
            'text-sm text-muted-foreground select-none',
          )}
        >
          Monthly
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Actions */}
      <div className="flex items-center justify-between pt-1">
        <Link
          href="/onboarding/setup/commitments"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Skip for now
        </Link>
        <Button
          type="submit"
          disabled={pending}
          className={cn(
            'rounded-full px-6',
            'bg-[color:var(--bronze-500)] hover:bg-[color:var(--bronze-600)] text-white',
            'shadow-[0_4px_14px_-4px_rgba(163,133,102,0.55)]',
            'hover:shadow-[0_6px_18px_-4px_rgba(163,133,102,0.7)] hover:-translate-y-px',
            'transition-all duration-200 ease-[var(--ease-apple)]',
          )}
        >
          {pending ? 'Saving…' : 'Add salary →'}
        </Button>
      </div>
    </form>
  );
}
