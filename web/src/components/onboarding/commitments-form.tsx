'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { createOnboardingCommitmentsAction } from '@/lib/onboarding/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Category = { id: string; name: string; icon: string | null };

type CommitmentRow = {
  description: string;
  amount: string;
  day: number;
  category_id: string;
};

type Preset = {
  label: string;
  description: string;
  categoryName: string;
};

const PRESETS: Preset[] = [
  { label: 'Rent', description: 'Rent', categoryName: 'Rent / Mortgage' },
  { label: 'Internet', description: 'Internet', categoryName: 'Utilities' },
  { label: 'Phone', description: 'Phone bill', categoryName: 'Utilities' },
  { label: 'Netflix', description: 'Netflix', categoryName: 'Lifestyle' },
  { label: 'Spotify', description: 'Spotify', categoryName: 'Lifestyle' },
  { label: 'Car loan', description: 'Car loan', categoryName: 'Other expense' },
  { label: 'Insurance', description: 'Insurance', categoryName: 'Insurance' },
  { label: 'Gym', description: 'Gym membership', categoryName: 'Lifestyle' },
];

function blankRow(defaultCategoryId: string): CommitmentRow {
  return {
    description: '',
    amount: '',
    day: new Date().getUTCDate(),
    category_id: defaultCategoryId,
  };
}

export function CommitmentsForm({
  categories,
  defaultDay,
}: {
  categories: Category[];
  defaultDay: number;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const otherExpenseCategory =
    categories.find((c) => c.name === 'Other expense') ?? categories[0];
  const defaultCategoryId = otherExpenseCategory?.id ?? '';

  const [rows, setRows] = useState<CommitmentRow[]>([
    blankRow(defaultCategoryId),
  ]);

  function addPreset(preset: Preset) {
    const cat =
      categories.find((c) => c.name === preset.categoryName) ?? otherExpenseCategory;
    setRows((prev) => [
      ...prev,
      {
        description: preset.description,
        amount: '',
        day: defaultDay,
        category_id: cat?.id ?? defaultCategoryId,
      },
    ]);
  }

  function updateRow(index: number, field: keyof CommitmentRow, value: string | number) {
    setRows((prev) =>
      prev.map((row, i) =>
        i === index ? { ...row, [field]: value } : row,
      ),
    );
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  function addBlankRow() {
    setRows((prev) => [...prev, blankRow(defaultCategoryId)]);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    // Filter out completely empty rows
    const filledRows = rows.filter(
      (r) => r.description.trim() !== '' || r.amount.trim() !== '',
    );

    const formData = new FormData();
    formData.set('rows', JSON.stringify(filledRows));

    startTransition(async () => {
      const result = await createOnboardingCommitmentsAction(formData);
      if (result?.error) {
        setError(result.error);
        toast.error(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Preset chips */}
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground mb-3">
          Quick add
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => addPreset(preset)}
              className={cn(
                'rounded-full px-3 py-1.5 text-xs font-medium',
                'bg-surface-soft hover:bg-[color:var(--bronze-100)]/60',
                'border border-foreground/[0.08]',
                'transition-colors duration-150',
                'cursor-pointer',
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rows */}
      <div className="space-y-4">
        {rows.map((row, i) => (
          <div
            key={i}
            className="rounded-2xl bg-foreground/[0.02] border border-foreground/[0.06] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Item {i + 1}
              </span>
              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  aria-label={`Remove item ${i + 1}`}
                  className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded-lg"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  </svg>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs text-muted-foreground">Description</Label>
                <Input
                  value={row.description}
                  onChange={(e) => updateRow(i, 'description', e.target.value)}
                  placeholder="e.g. Netflix"
                  className="rounded-xl text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Amount (MYR)</Label>
                <Input
                  value={row.amount}
                  onChange={(e) => updateRow(i, 'amount', e.target.value)}
                  inputMode="decimal"
                  placeholder="50.00"
                  className="rounded-xl text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Day of month</Label>
                <Input
                  type="number"
                  min={1}
                  max={31}
                  value={row.day}
                  onChange={(e) => updateRow(i, 'day', Number(e.target.value))}
                  className="rounded-xl text-sm"
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs text-muted-foreground">Category</Label>
                <Select
                  value={row.category_id}
                  onValueChange={(v) => updateRow(i, 'category_id', v)}
                >
                  <SelectTrigger className="rounded-xl text-sm">
                    <SelectValue placeholder="Choose category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.icon ? `${c.icon}  ` : ''}
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add another */}
      <button
        type="button"
        onClick={addBlankRow}
        className={cn(
          'w-full rounded-2xl border border-dashed border-foreground/[0.15]',
          'py-3 text-sm text-muted-foreground',
          'hover:border-[color:var(--bronze-400)] hover:text-foreground',
          'transition-colors duration-150',
        )}
      >
        + Add another
      </button>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Bottom actions */}
      <div className="flex items-center justify-between pt-1">
        <Link
          href="/app"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Skip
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
          {pending ? 'Saving…' : 'Done →'}
        </Button>
      </div>
    </form>
  );
}
