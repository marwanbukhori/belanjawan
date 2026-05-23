import { describe, it, expect } from 'vitest';
import { receiptConfirmSchema } from '@/lib/receipts/schema';

const uuid = '550e8400-e29b-41d4-a716-446655440000';

describe('receiptConfirmSchema', () => {
  it('accepts a full confirmation', () => {
    const r = receiptConfirmSchema.safeParse({
      receipt_id: uuid,
      merchant: 'Mydin',
      amount: '87.40',
      occurred_at: '2026-05-23',
      account_id: uuid,
      category_id: uuid,
    });
    expect(r.success).toBe(true);
  });

  it('rejects empty merchant', () => {
    const r = receiptConfirmSchema.safeParse({
      receipt_id: uuid,
      merchant: '',
      amount: '87.40',
      occurred_at: '2026-05-23',
      account_id: uuid,
      category_id: uuid,
    });
    expect(r.success).toBe(false);
  });
});
