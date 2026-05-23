'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { recurringInputSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';
import { getCurrentHousehold } from '@/lib/households/queries';

function parse(formData: FormData) {
  return recurringInputSchema.safeParse({
    amount: String(formData.get('amount') ?? ''),
    direction: String(formData.get('direction') ?? 'debit'),
    account_id: String(formData.get('account_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    description: String(formData.get('description') ?? ''),
    notes: String(formData.get('notes') ?? ''),
    cadence: String(formData.get('cadence') ?? 'monthly'),
    interval_n: String(formData.get('interval_n') ?? '1'),
    next_run_at: String(formData.get('next_run_at') ?? new Date().toISOString()),
    end_at: String(formData.get('end_at') ?? '') || undefined,
  });
}

export async function createRecurringAction(formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  const { error } = await supabase.from('recurring_rules').insert({
    household_id: household.id,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    member_id: user.id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    direction: parsed.data.direction,
    description: parsed.data.description,
    notes: parsed.data.notes || null,
    cadence: parsed.data.cadence,
    interval_n: parsed.data.interval_n,
    next_run_at: parsed.data.next_run_at.toISOString(),
    end_at: parsed.data.end_at?.toISOString() ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath('/app/recurring');
  redirect('/app/recurring');
}

export async function updateRecurringAction(id: string, formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const supabase = await createClient();
  const { error } = await supabase
    .from('recurring_rules')
    .update({
      account_id: parsed.data.account_id,
      category_id: parsed.data.category_id,
      amount_cents: parseMyrToCents(parsed.data.amount),
      direction: parsed.data.direction,
      description: parsed.data.description,
      notes: parsed.data.notes || null,
      cadence: parsed.data.cadence,
      interval_n: parsed.data.interval_n,
      next_run_at: parsed.data.next_run_at.toISOString(),
      end_at: parsed.data.end_at?.toISOString() ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/app/recurring');
  redirect('/app/recurring');
}

export async function toggleRecurringActiveAction(id: string, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('recurring_rules')
    .update({ active, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/app/recurring');
}

export async function deleteRecurringAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('recurring_rules').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/app/recurring');
}
