import { createClient } from '@/lib/supabase/server';

export type ReceiptRow = {
  id: string;
  storage_path: string;
  mime_type: string | null;
  ocr_status: 'pending' | 'done' | 'failed' | 'skipped';
  ocr_confidence: number | null;
  confirmed_at: string | null;
  created_at: string;
  signed_url?: string;
};

export async function listOrphanReceipts(): Promise<ReceiptRow[]> {
  const supabase = await createClient();
  // Orphan = not yet linked to any transaction
  const { data: receipts } = await supabase
    .from('receipts')
    .select('id, storage_path, mime_type, ocr_status, ocr_confidence, confirmed_at, created_at')
    .order('created_at', { ascending: false });
  if (!receipts) return [];

  // Filter out receipts referenced by any transaction
  const ids = receipts.map((r) => r.id);
  const { data: linked } = await supabase
    .from('transactions')
    .select('receipt_id')
    .in('receipt_id', ids);
  const linkedIds = new Set((linked ?? []).map((t) => t.receipt_id));

  return receipts.filter((r) => !linkedIds.has(r.id)) as ReceiptRow[];
}

export async function getReceipt(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('receipts')
    .select('id, household_id, uploaded_by, storage_path, mime_type, ocr_status, ocr_raw_text, ocr_parsed, ocr_confidence, confirmed_at, created_at')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function getReceiptSignedUrl(storagePath: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from('receipts')
    .createSignedUrl(storagePath, 3600); // 1h
  return data?.signedUrl ?? null;
}
