import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

export const transactionInputSchema = z.object({
  amount: z
    .string()
    .min(1)
    .refine((v) => {
      try {
        return parseMyrToCents(v) > 0;
      } catch {
        return false;
      }
    }, 'Amount must be a positive number with up to 2 decimals'),
  direction: z.enum(['debit', 'credit']),
  account_id: z.string().uuid(),
  category_id: z.string().uuid(),
  occurred_at: z.coerce.date(),
  description: z.string().max(200),
  notes: z.string().max(2000).optional().default(''),
});

export type TransactionInput = z.infer<typeof transactionInputSchema>;
