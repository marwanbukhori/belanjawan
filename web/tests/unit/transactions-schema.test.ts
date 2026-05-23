import { describe, it, expect } from 'vitest';
import { transactionInputSchema } from '@/lib/transactions/schema';

describe('transactionInputSchema', () => {
  const valid = {
    amount: '12.34',
    direction: 'debit' as const,
    account_id: '550e8400-e29b-41d4-a716-446655440001',
    category_id: '550e8400-e29b-41d4-a716-446655440002',
    occurred_at: new Date('2026-05-23T08:00:00Z'),
    description: 'lunch',
    notes: '',
  };

  it('accepts valid input', () => {
    const r = transactionInputSchema.safeParse(valid);
    expect(r.success).toBe(true);
  });

  it('rejects non-positive amounts', () => {
    const r = transactionInputSchema.safeParse({ ...valid, amount: '0' });
    expect(r.success).toBe(false);
  });

  it('rejects malformed amounts', () => {
    const r = transactionInputSchema.safeParse({ ...valid, amount: 'abc' });
    expect(r.success).toBe(false);
  });

  it('requires a category id', () => {
    const r = transactionInputSchema.safeParse({ ...valid, category_id: '' });
    expect(r.success).toBe(false);
  });
});
