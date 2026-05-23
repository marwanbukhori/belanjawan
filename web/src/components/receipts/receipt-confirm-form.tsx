'use client';

import { useState, useTransition } from 'react';
import { confirmReceiptAction } from '@/lib/receipts/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { ReceiptDraft } from '@/lib/receipts/parse';

type Account = { id: string; name: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

export function ReceiptConfirmForm({
  receiptId,
  draft,
  accounts,
  categories,
}: {
  receiptId: string;
  draft: ReceiptDraft;
  accounts: Account[];
  categories: Category[];
}) {
  const [pending, startTransition] = useTransition();
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState<string>('');

  const expenseCategories = categories.filter((c) => c.kind === 'expense');

  const dateDefault = draft.date
    ? draft.date.toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const amountDefault = draft.total_cents != null ? (draft.total_cents / 100).toFixed(2) : '';

  const lowConfidence = draft.confidence < 0.6;

  return (
    <form
      action={(formData) => {
        formData.set('receipt_id', receiptId);
        formData.set('account_id', accountId);
        formData.set('category_id', categoryId);
        const raw = String(formData.get('occurred_at') ?? '');
        if (raw && raw.length === 10) formData.set('occurred_at', `${raw}T00:00:00.000Z`);
        startTransition(async () => {
          const result = await confirmReceiptAction(formData);
          if (result?.error) toast.error(result.error);
        });
      }}
      className="space-y-4 max-w-md"
    >
      {lowConfidence && (
        <div className="text-xs text-amber-400 border border-amber-500/40 bg-amber-500/5 rounded-md p-2">
          OCR confidence is low ({Math.round(draft.confidence * 100)}%). Double-check the fields below.
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="merchant">Merchant</Label>
        <Input id="merchant" name="merchant" defaultValue={draft.merchant ?? ''} required />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount (MYR)</Label>
          <Input id="amount" name="amount" inputMode="decimal" required defaultValue={amountDefault} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="occurred_at">Date</Label>
          <Input id="occurred_at" name="occurred_at" type="date" required defaultValue={dateDefault} />
        </div>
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
            {expenseCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon ? `${c.icon}  ` : ''}{c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={pending || !accountId || !categoryId} className="w-full">
        {pending ? 'Saving…' : 'Save as transaction'}
      </Button>
    </form>
  );
}
