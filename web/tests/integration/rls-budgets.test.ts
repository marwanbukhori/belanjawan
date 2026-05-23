import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — budgets', () => {
  it("user A cannot read user B's budgets", async () => {
    const a = await makeUserWithHousehold('Alice');
    const b = await makeUserWithHousehold('Bob');

    const { data: cat } = await b.admin
      .from('categories')
      .select('id')
      .is('household_id', null)
      .limit(1)
      .single();

    // Bob creates a budget
    const { error: insertErr } = await b.client.from('budgets').insert({
      household_id: b.householdId,
      category_id: cat!.id,
      amount_cents: 50000,
      period_unit: 'month',
    });
    expect(insertErr).toBeNull();

    // Alice tries to see Bob's budgets — RLS hides them
    const { data: aSeesBob } = await a.client
      .from('budgets')
      .select('id, amount_cents');
    expect(aSeesBob).toEqual([]);

    // Bob sees his own
    const { data: bOwn } = await b.client
      .from('budgets')
      .select('id, amount_cents');
    expect(bOwn).toHaveLength(1);
    expect(bOwn?.[0]?.amount_cents).toBe(50000);

    await deleteUser(a.admin, a.id);
    await deleteUser(b.admin, b.id);
  });
});
