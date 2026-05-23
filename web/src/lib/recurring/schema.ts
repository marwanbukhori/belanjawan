import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = z.string().regex(uuidRegex, 'Invalid UUID');

export const recurringInputSchema = z.object({
  amount: z
    .string()
    .min(1)
    .refine((v) => {
      try {
        return parseMyrToCents(v) > 0;
      } catch {
        return false;
      }
    }, 'Amount must be a positive number'),
  direction: z.enum(['debit', 'credit']),
  account_id: uuid,
  category_id: uuid,
  description: z.string().max(200).default(''),
  notes: z.string().max(2000).optional().default(''),
  cadence: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  interval_n: z.coerce.number().int().min(1),
  next_run_at: z.coerce.date(),
  end_at: z.coerce.date().optional().nullable(),
});

export type RecurringInput = z.infer<typeof recurringInputSchema>;
