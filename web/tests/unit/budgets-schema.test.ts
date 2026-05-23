import { describe, it, expect } from 'vitest';
import { budgetInputSchema } from '@/lib/budgets/schema';

const validUuid = '11111111-1111-1111-1111-111111111111';

describe('budgetInputSchema', () => {
  const valid = {
    amount: '500.00',
    period_unit: 'month' as const,
    category_id: validUuid,
    member_id: '',
  };

  it('accepts a valid household-wide-category budget', () => {
    expect(budgetInputSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts a household-wide-total budget (no category, no member)', () => {
    const r = budgetInputSchema.safeParse({ ...valid, category_id: '' });
    expect(r.success).toBe(true);
  });

  it('rejects zero or negative amounts', () => {
    expect(budgetInputSchema.safeParse({ ...valid, amount: '0' }).success).toBe(false);
    expect(budgetInputSchema.safeParse({ ...valid, amount: '-1' }).success).toBe(false);
  });

  it('rejects garbage amounts', () => {
    expect(budgetInputSchema.safeParse({ ...valid, amount: 'abc' }).success).toBe(false);
  });

  it('rejects malformed UUID', () => {
    expect(
      budgetInputSchema.safeParse({ ...valid, category_id: 'not-a-uuid' }).success,
    ).toBe(false);
  });

  it('accepts yearly period', () => {
    const r = budgetInputSchema.safeParse({ ...valid, period_unit: 'year' });
    expect(r.success).toBe(true);
  });
});
