import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const optionalUuid = z
  .string()
  .transform((v) => v.trim())
  .refine((v) => v === '' || UUID_REGEX.test(v), 'Invalid UUID')
  .transform((v) => (v === '' ? null : v));

export const budgetInputSchema = z.object({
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
  period_unit: z.enum(['month', 'year']),
  category_id: optionalUuid,
  member_id: optionalUuid,
});

export type BudgetInput = z.infer<typeof budgetInputSchema>;
