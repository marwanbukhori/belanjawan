'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getCurrentHousehold } from '@/lib/households/queries';
import { parseMyrToCents } from '@/lib/money';

/** Compute the next occurrence of a given day-of-month at midnight UTC. */
function nextRunAt(dayOfMonth: number): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth(); // 0-based
  const today = now.getUTCDate();

  let target: Date;
  if (today <= dayOfMonth) {
    // Use this month — but clamp to last day if day > month length
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const clampedDay = Math.min(dayOfMonth, lastDay);
    target = new Date(Date.UTC(year, month, clampedDay));
  } else {
    // Push to next month
    const nextMonth = month + 1;
    const nextYear = nextMonth > 11 ? year + 1 : year;
    const nm = nextMonth > 11 ? 0 : nextMonth;
    const lastDay = new Date(Date.UTC(nextYear, nm + 1, 0)).getUTCDate();
    const clampedDay = Math.min(dayOfMonth, lastDay);
    target = new Date(Date.UTC(nextYear, nm, clampedDay));
  }

  return target.toISOString();
}

const salarySchema = z.object({
  amount: z.string().min(1, 'Amount is required'),
  payday: z.coerce.number().int().min(1).max(31),
  description: z.string().min(1, 'Description is required'),
});

export async function createOnboardingSalaryAction(formData: FormData) {
  const parsed = salarySchema.safeParse({
    amount: String(formData.get('amount') ?? ''),
    payday: String(formData.get('payday') ?? '1'),
    description: String(formData.get('description') ?? 'Salary'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  let amountCents: number;
  try {
    amountCents = parseMyrToCents(parsed.data.amount);
  } catch {
    return { error: 'Invalid amount. Use a decimal number like 5000.00' };
  }

  if (amountCents <= 0) return { error: 'Amount must be greater than 0.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  // Fetch the "Salary" income category (global, household_id IS NULL)
  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, kind')
    .eq('kind', 'income')
    .is('household_id', null);

  const salaryCategory =
    (categories ?? []).find((c) => c.name === 'Salary') ?? (categories ?? [])[0];

  if (!salaryCategory) return { error: 'No income category found. Please contact support.' };

  // Fetch the household's Cash account
  const { data: cashAccount } = await supabase
    .from('accounts')
    .select('id')
    .eq('household_id', household.id)
    .eq('name', 'Cash')
    .maybeSingle();

  if (!cashAccount) return { error: 'No Cash account found for this household.' };

  const { error: insertError } = await supabase.from('recurring_rules').insert({
    household_id: household.id,
    account_id: cashAccount.id,
    category_id: salaryCategory.id,
    member_id: user.id,
    amount_cents: amountCents,
    direction: 'credit',
    cadence: 'monthly',
    interval_n: 1,
    next_run_at: nextRunAt(parsed.data.payday),
    description: parsed.data.description,
  });

  if (insertError) return { error: insertError.message };

  redirect('/onboarding/setup/commitments');
}

const commitmentRowSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  amount: z.string().min(1, 'Amount is required'),
  day: z.coerce.number().int().min(1).max(31),
  category_id: z.string().uuid('Invalid category'),
});

export async function createOnboardingCommitmentsAction(formData: FormData) {
  const rawRows = String(formData.get('rows') ?? '[]');

  let rows: unknown[];
  try {
    rows = JSON.parse(rawRows);
  } catch {
    return { error: 'Failed to parse commitments data.' };
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    // Nothing to insert — just proceed to app
    redirect('/app');
  }

  const validatedRows = [];
  for (let i = 0; i < rows.length; i++) {
    const result = commitmentRowSchema.safeParse(rows[i]);
    if (!result.success) {
      return { error: `Row ${i + 1}: ${result.error.issues[0]?.message ?? 'Invalid input'}` };
    }
    let amountCents: number;
    try {
      amountCents = parseMyrToCents(result.data.amount);
    } catch {
      return { error: `Row ${i + 1}: Invalid amount.` };
    }
    if (amountCents <= 0) return { error: `Row ${i + 1}: Amount must be greater than 0.` };
    validatedRows.push({ ...result.data, amountCents });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  const { data: cashAccount } = await supabase
    .from('accounts')
    .select('id')
    .eq('household_id', household.id)
    .eq('name', 'Cash')
    .maybeSingle();

  if (!cashAccount) return { error: 'No Cash account found for this household.' };

  const inserts = validatedRows.map((row) => ({
    household_id: household.id,
    account_id: cashAccount.id,
    category_id: row.category_id,
    member_id: user.id,
    amount_cents: row.amountCents,
    direction: 'debit' as const,
    cadence: 'monthly' as const,
    interval_n: 1,
    next_run_at: nextRunAt(row.day),
    description: row.description,
  }));

  const { error: insertError } = await supabase.from('recurring_rules').insert(inserts);
  if (insertError) return { error: insertError.message };

  redirect('/app');
}
