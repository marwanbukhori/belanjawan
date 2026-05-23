'use client';

import { useState, useTransition } from 'react';
import { createBudgetAction, updateBudgetAction } from '@/lib/budgets/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

type Category = { id: string; name: string; icon: string | null; kind: string };
type Member = { user_id: string; display_name: string };

const UNSCOPED = '__none__';

type BudgetEditable = {
  id?: string;
  amount_cents?: number;
  period_unit?: 'month' | 'year';
  category_id?: string | null;
  member_id?: string | null;
};

export function BudgetForm({
  categories,
  members,
  initial,
}: {
  categories: Category[];
  members: Member[];
  initial?: BudgetEditable;
}) {
  const [pending, startTransition] = useTransition();
  const [periodUnit, setPeriodUnit] = useState<'month' | 'year'>(initial?.period_unit ?? 'month');
  const [categoryId, setCategoryId] = useState<string>(initial?.category_id ?? UNSCOPED);
  const [memberId, setMemberId] = useState<string>(initial?.member_id ?? UNSCOPED);

  const expenseCategories = categories.filter((c) => c.kind === 'expense');
  const isEdit = Boolean(initial?.id);

  return (
    <form
      action={(formData) => {
        formData.set('period_unit', periodUnit);
        formData.set('category_id', categoryId === UNSCOPED ? '' : categoryId);
        formData.set('member_id', memberId === UNSCOPED ? '' : memberId);
        startTransition(async () => {
          const result = isEdit && initial?.id
            ? await updateBudgetAction(initial.id, formData)
            : await createBudgetAction(formData);
          if (result?.error) toast.error(result.error);
        });
      }}
      className="space-y-4 max-w-md w-full"
    >
      <div className="space-y-2">
        <Label htmlFor="amount">Amount (MYR)</Label>
        <Input
          id="amount"
          name="amount"
          inputMode="decimal"
          placeholder="500.00"
          required
          className="w-full"
          defaultValue={
            initial?.amount_cents != null ? (initial.amount_cents / 100).toFixed(2) : ''
          }
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <Label>Period</Label>
        <Select value={periodUnit} onValueChange={(v) => v && setPeriodUnit(v as 'month' | 'year')}>
          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="month">Monthly</SelectItem>
            <SelectItem value="year">Yearly</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={(v) => v && setCategoryId(v)}>
          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSCOPED}>Whole household (total)</SelectItem>
            {expenseCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon ? `${c.icon}  ` : ''}{c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Member</Label>
        <Select value={memberId} onValueChange={(v) => v && setMemberId(v)}>
          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSCOPED}>Whole household</SelectItem>
            {members.map((m) => (
              <SelectItem key={m.user_id} value={m.user_id}>{m.display_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Saving…' : (isEdit ? 'Update budget' : 'Create budget')}
      </Button>
    </form>
  );
}
