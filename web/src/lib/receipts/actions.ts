'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { receiptConfirmSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';
import { getCurrentHousehold } from '@/lib/households/queries';

/**
 * Upload an image to storage and create a receipts row in 'pending' status.
 * Returns the new receipt id and signed URL the client can use.
 */
export async function uploadReceiptAction(formData: FormData) {
  const file = formData.get('file');
  if (!(file instanceof File)) return { error: 'No file provided.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  // 1. Insert pending receipt row to mint an id
  const { data: receipt, error: insertErr } = await supabase
    .from('receipts')
    .insert({
      household_id: household.id,
      uploaded_by: user.id,
      storage_path: '__pending__',
      mime_type: file.type,
      ocr_status: 'pending',
    })
    .select('id')
    .single();
  if (insertErr || !receipt) return { error: insertErr?.message ?? 'Insert failed.' };

  // 2. Upload to storage at <household_id>/<receipt_id>.<ext>
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${household.id}/${receipt.id}.${ext}`;
  const buffer = await file.arrayBuffer();

  const { error: uploadErr } = await supabase.storage
    .from('receipts')
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (uploadErr) {
    // Best-effort cleanup
    await supabase.from('receipts').delete().eq('id', receipt.id);
    return { error: uploadErr.message };
  }

  // 3. Update receipts row with final path
  await supabase
    .from('receipts')
    .update({ storage_path: path })
    .eq('id', receipt.id);

  return { receipt_id: receipt.id, storage_path: path };
}

/**
 * Confirm a receipt by recording the OCR result and (optionally) creating a transaction.
 */
export async function confirmReceiptAction(formData: FormData) {
  const parsed = receiptConfirmSchema.safeParse({
    receipt_id: String(formData.get('receipt_id') ?? ''),
    merchant: String(formData.get('merchant') ?? ''),
    amount: String(formData.get('amount') ?? ''),
    occurred_at: String(formData.get('occurred_at') ?? new Date().toISOString()),
    account_id: String(formData.get('account_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };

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

  // 1. Update receipt: mark done + confirmed, store parsed merchant
  const { error: updateErr } = await supabase
    .from('receipts')
    .update({
      ocr_status: 'done',
      ocr_parsed: { merchant: parsed.data.merchant, total_cents: parseMyrToCents(parsed.data.amount), date: parsed.data.occurred_at.toISOString() },
      confirmed_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.receipt_id);
  if (updateErr) return { error: updateErr.message };

  // 2. Create the linked transaction
  const { error: txnErr } = await supabase.from('transactions').insert({
    household_id: account.household_id,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    member_id: user.id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    direction: 'debit',
    occurred_at: parsed.data.occurred_at.toISOString(),
    description: parsed.data.merchant,
    notes: parsed.data.notes || null,
    receipt_id: parsed.data.receipt_id,
  });
  if (txnErr) return { error: txnErr.message };

  revalidatePath('/app/receipts');
  revalidatePath('/app/transactions');
  revalidatePath('/app');
  redirect('/app/transactions');
}

export async function deleteReceiptAction(id: string) {
  const supabase = await createClient();
  // Find storage path first
  const { data: receipt } = await supabase
    .from('receipts')
    .select('storage_path')
    .eq('id', id)
    .single();

  if (receipt?.storage_path && receipt.storage_path !== '__pending__') {
    await supabase.storage.from('receipts').remove([receipt.storage_path]);
  }
  await supabase.from('receipts').delete().eq('id', id);
  revalidatePath('/app/receipts');
}
