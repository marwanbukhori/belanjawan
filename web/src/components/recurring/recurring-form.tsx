'use client';

import { useState, useTransition } from 'react';
import { createRecurringAction, updateRecurringAction } from '@/lib/recurring/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

type Account = { id: string; name: string; kind: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

type RecurringEditable = {
  id?: string;
  amount_cents?: number;
  direction?: 'debit' | 'credit';
  account_id?: string | null;
  category_id?: string | null;
  description?: string;
  cadence?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval_n?: number;
  next_run_at?: string;
};

function isoToLocalDate(iso?: string) {
  if (!iso) return new Date().toISOString().slice(0, 10);
  return new Date(iso).toISOString().slice(0, 10);
}

export function RecurringForm({
  accounts,
  categories,
  initial,
}: {
  accounts: Account[];
  categories: Category[];
  initial?: RecurringEditable;
}) {
  const [pending, startTransition] = useTransition();
  const [direction, setDirection] = useState<'debit' | 'credit'>(initial?.direction ?? 'debit');
  const [accountId, setAccountId] = useState<string>(initial?.account_id ?? accounts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState<string>(initial?.category_id ?? '');
  const [cadence, setCadence] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>(initial?.cadence ?? 'monthly');

  const filteredCategories = categories.filter((c) =>
    direction === 'credit' ? c.kind === 'income' : c.kind === 'expense',
  );
  const isEdit = Boolean(initial?.id);

  return (
    <form
      action={(formData) => {
        formData.set('direction', direction);
        formData.set('account_id', accountId);
        formData.set('category_id', categoryId);
        formData.set('cadence', cadence);
        // Ensure next_run_at is ISO
        const raw = String(formData.get('next_run_at') ?? '');
        if (raw && raw.length === 10) formData.set('next_run_at', `${raw}T00:00:00.000Z`);
        startTransition(async () => {
          const result = isEdit && initial?.id
            ? await updateRecurringAction(initial.id, formData)
            : await createRecurringAction(formData);
          if (result?.error) toast.error(result.error);
        });
      }}
      className="space-y-4 max-w-md"
    >
      <div className="flex gap-2">
        <Button
          type="button"
          variant={direction === 'debit' ? 'default' : 'outline'}
          onClick={() => setDirection('debit')}
          className="flex-1"
        >
          Expense
        </Button>
        <Button
          type="button"
          variant={direction === 'credit' ? 'default' : 'outline'}
          onClick={() => setDirection('credit')}
          className="flex-1"
        >
          Income
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount (MYR)</Label>
        <Input
          id="amount"
          name="amount"
          inputMode="decimal"
          required
          defaultValue={initial?.amount_cents != null ? (initial.amount_cents / 100).toFixed(2) : ''}
          placeholder="50.00"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input id="description" name="description" defaultValue={initial?.description ?? ''} placeholder="e.g. Netflix" />
      </div>

      <div className="space-y-2">
        <Label>Account</Label>
        <Select value={accountId} onValueChange={setAccountId}>
          <SelectTrigger><SelectValue placeholder="Choose account" /></SelectTrigger>
          <SelectContent>
            {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger><SelectValue placeholder="Choose category" /></SelectTrigger>
          <SelectContent>
            {filteredCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon ? `${c.icon}  ` : ''}{c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="interval_n">Every</Label>
          <Input
            id="interval_n"
            name="interval_n"
            type="number"
            min={1}
            defaultValue={initial?.interval_n ?? 1}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Cadence</Label>
          <Select value={cadence} onValueChange={(v) => setCadence(v as typeof cadence)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Day(s)</SelectItem>
              <SelectItem value="weekly">Week(s)</SelectItem>
              <SelectItem value="monthly">Month(s)</SelectItem>
              <SelectItem value="yearly">Year(s)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="next_run_at">First run on</Label>
        <Input
          id="next_run_at"
          name="next_run_at"
          type="date"
          required
          defaultValue={isoToLocalDate(initial?.next_run_at)}
        />
      </div>

      <Button type="submit" disabled={pending || !accountId || !categoryId} className="w-full">
        {pending ? 'Saving…' : (isEdit ? 'Update rule' : 'Create rule')}
      </Button>
    </form>
  );
}
