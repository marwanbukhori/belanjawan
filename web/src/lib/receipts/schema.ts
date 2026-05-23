import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = z.string().regex(uuidRegex, 'Invalid UUID');

export const receiptConfirmSchema = z.object({
  receipt_id: uuid,
  merchant: z.string().min(1).max(120),
  amount: z.string().refine((v) => {
    try { return parseMyrToCents(v) > 0; } catch { return false; }
  }, 'Amount must be a positive number'),
  occurred_at: z.coerce.date(),
  account_id: uuid,
  category_id: uuid,
  notes: z.string().max(2000).optional().default(''),
});

export type ReceiptConfirm = z.infer<typeof receiptConfirmSchema>;
