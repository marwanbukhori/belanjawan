'use client';

import { useState, useTransition } from 'react';
import { Pencil } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { renameHouseholdAction } from '@/lib/households/actions';

/**
 * Section-level "Edit account" button.
 *
 * Today: edits the household name (the only writable account-level
 * field). Designed to scale — when we add display name, profile photo,
 * locale, etc., they slot into this same dialog as additional fields.
 */
export function EditAccountButton({
  initialHouseholdName,
}: {
  initialHouseholdName: string;
}) {
  const [open, setOpen] = useState(false);
  const [householdName, setHouseholdName] = useState(initialHouseholdName);
  const [pending, startTransition] = useTransition();

  const householdDirty =
    householdName.trim() !== initialHouseholdName.trim() && householdName.trim().length > 0;
  const anyDirty = householdDirty;

  function handleOpenChange(o: boolean) {
    setOpen(o);
    if (o) setHouseholdName(initialHouseholdName); // reset on open
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Edit account"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)] hover:bg-[color:var(--bronze-100)]/60 dark:hover:bg-[color:var(--bronze-500)]/10 transition-colors"
        >
          <Pencil className="size-3.5" strokeWidth={2} />
          Edit
        </button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Edit account</DialogTitle>
          <DialogDescription>
            Update your account-level settings. More options (display name, photo,
            notifications) will appear here over time.
          </DialogDescription>
        </DialogHeader>

        <form
          action={(formData) =>
            startTransition(async () => {
              if (householdDirty) {
                const result = await renameHouseholdAction(formData);
                if (result?.error) {
                  toast.error(result.error);
                  return;
                }
              }
              toast.success('Account updated');
              setOpen(false);
            })
          }
          className="space-y-5"
        >
          <div className="space-y-2">
            <Label htmlFor="household-name">Household name</Label>
            <Input
              id="household-name"
              name="name"
              value={householdName}
              onChange={(e) => setHouseholdName(e.target.value)}
              maxLength={80}
              required
              autoFocus
              placeholder="e.g. The Bukhori Family"
            />
            <p className="text-[11px] text-muted-foreground">
              Shown across the app for every household member.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={pending || !anyDirty}
              className="rounded-full"
            >
              {pending ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
