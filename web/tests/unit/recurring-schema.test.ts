// web/tests/unit/recurring-schema.test.ts
import { describe, it, expect } from 'vitest';
import { recurringInputSchema } from '@/lib/recurring/schema';

const uuid = '550e8400-e29b-41d4-a716-446655440000';

describe('recurringInputSchema', () => {
  const valid = {
    amount: '3500.00',
    direction: 'credit' as const,
    account_id: uuid,
    category_id: uuid,
    description: 'Salary',
    cadence: 'monthly' as const,
    interval_n: '1',
    next_run_at: '2026-06-01T00:00:00.000Z',
  };

  it('accepts a valid monthly salary rule', () => {
    expect(recurringInputSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects interval less than 1', () => {
    expect(recurringInputSchema.safeParse({ ...valid, interval_n: '0' }).success).toBe(false);
  });

  it('rejects garbage amount', () => {
    expect(recurringInputSchema.safeParse({ ...valid, amount: 'NaN' }).success).toBe(false);
  });

  it('rejects invalid cadence', () => {
    expect(recurringInputSchema.safeParse({ ...valid, cadence: 'hourly' }).success).toBe(false);
  });

  it('coerces next_run_at to Date', () => {
    const r = recurringInputSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.next_run_at).toBeInstanceOf(Date);
  });
});
