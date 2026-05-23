'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { budgetInputSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';
import { getCurrentHousehold } from '@/lib/households/queries';

function parse(formData: FormData) {
  return budgetInputSchema.safeParse({
    amount: String(formData.get('amount') ?? ''),
    period_unit: String(formData.get('period_unit') ?? 'month'),
    category_id: String(formData.get('category_id') ?? ''),
    member_id: String(formData.get('member_id') ?? ''),
  });
}

export async function createBudgetAction(formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  const { error } = await supabase.from('budgets').insert({
    household_id: household.id,
    category_id: parsed.data.category_id,
    member_id: parsed.data.member_id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    period_unit: parsed.data.period_unit,
  });
  if (error) return { error: error.message };

  revalidatePath('/app/budgets');
  revalidatePath('/app');
  redirect('/app/budgets');
}

export async function updateBudgetAction(id: string, formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('budgets')
    .update({
      category_id: parsed.data.category_id,
      member_id: parsed.data.member_id,
      amount_cents: parseMyrToCents(parsed.data.amount),
      period_unit: parsed.data.period_unit,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/app/budgets');
  revalidatePath('/app');
  redirect('/app/budgets');
}

export async function deleteBudgetAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/app/budgets');
  revalidatePath('/app');
}
