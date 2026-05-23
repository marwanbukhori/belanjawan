'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { transactionInputSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';

export async function createTransactionAction(formData: FormData) {
  const raw = {
    amount: String(formData.get('amount') ?? ''),
    direction: String(formData.get('direction') ?? 'debit'),
    account_id: String(formData.get('account_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    occurred_at: String(formData.get('occurred_at') ?? new Date().toISOString()),
    description: String(formData.get('description') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  };

  const parsed = transactionInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // Resolve household via the account
  const { data: account } = await supabase
    .from('accounts')
    .select('household_id')
    .eq('id', parsed.data.account_id)
    .single();
  if (!account) return { error: 'Account not found.' };

  const { error } = await supabase.from('transactions').insert({
    household_id: account.household_id,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    member_id: user.id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    direction: parsed.data.direction,
    occurred_at: parsed.data.occurred_at.toISOString(),
    description: parsed.data.description,
    notes: parsed.data.notes || null,
  });
  if (error) return { error: error.message };

  revalidatePath('/app/transactions');
  revalidatePath('/app');
  redirect('/app/transactions');
}
