'use client';

import { useState, useTransition } from 'react';
import { createTransactionAction } from '@/lib/transactions/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { CategoryIcon } from '@/components/category-icon';

type Account = { id: string; name: string; kind: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

export function TxnForm({ accounts, categories }: { accounts: Account[]; categories: Category[] }) {
  const [pending, startTransition] = useTransition();
  const [direction, setDirection] = useState<'debit' | 'credit'>('debit');
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState<string>('');

  const filteredCategories = categories.filter((c) =>
    direction === 'credit' ? c.kind === 'income' : c.kind === 'expense',
  );

  return (
    <form
      action={(formData) => {
        formData.set('direction', direction);
        formData.set('account_id', accountId);
        formData.set('category_id', categoryId);
        startTransition(async () => {
          const result = await createTransactionAction(formData);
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
          placeholder="0.00"
          required
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <Label>Account</Label>
        <Select value={accountId} onValueChange={(value) => value && setAccountId(value)}>
          <SelectTrigger><SelectValue placeholder="Choose account" /></SelectTrigger>
          <SelectContent>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={(value) => value && setCategoryId(value)}>
          <SelectTrigger><SelectValue placeholder="Choose category" /></SelectTrigger>
          <SelectContent>
            {filteredCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                <div className="flex items-center gap-2">
                  <CategoryIcon name={c.icon} size="sm" />
                  <span>{c.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Input id="description" name="description" placeholder="e.g. lunch at Mydin" />
      </div>

      <input type="hidden" name="occurred_at" value={new Date().toISOString()} />

      <Button type="submit" disabled={pending || !accountId || !categoryId} className="w-full">
        {pending ? 'Saving…' : 'Save transaction'}
      </Button>
    </form>
  );
}
