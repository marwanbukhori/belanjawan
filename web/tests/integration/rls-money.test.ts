import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — money tables', () => {
  it("user A cannot read user B's transactions", async () => {
    const a = await makeUserWithHousehold('Alice');
    const b = await makeUserWithHousehold('Bob');

    // pick a global category id for the insert
    const { data: cat } = await a.admin
      .from('categories')
      .select('id')
      .is('household_id', null)
      .limit(1)
      .single();

    // Bob logs a transaction
    const { error: txErr } = await b.client.from('transactions').insert({
      household_id: b.householdId,
      account_id: b.accountId,
      category_id: cat!.id,
      member_id: b.id,
      amount_cents: 1234,
      direction: 'debit',
      description: 'lunch',
    });
    expect(txErr).toBeNull();

    // Alice tries to read Bob's transactions — RLS hides them
    const { data: aSeesBob } = await a.client
      .from('transactions')
      .select('id, description')
      .eq('household_id', b.householdId);
    expect(aSeesBob).toEqual([]);

    // Bob sees his own
    const { data: bOwn } = await b.client
      .from('transactions')
      .select('id, description');
    expect(bOwn).toHaveLength(1);
    expect(bOwn?.[0]?.description).toBe('lunch');

    await deleteUser(a.admin, a.id);
    await deleteUser(b.admin, b.id);
  });

  it('balance trigger updates account on debit + credit', async () => {
    const u = await makeUserWithHousehold('Carol');
    const { data: cat } = await u.admin
      .from('categories')
      .select('id')
      .is('household_id', null)
      .limit(1)
      .single();

    await u.client.from('transactions').insert([
      {
        household_id: u.householdId,
        account_id: u.accountId,
        category_id: cat!.id,
        member_id: u.id,
        amount_cents: 5000, // RM 50.00
        direction: 'credit',
        description: 'initial deposit',
      },
      {
        household_id: u.householdId,
        account_id: u.accountId,
        category_id: cat!.id,
        member_id: u.id,
        amount_cents: 1234, // RM 12.34
        direction: 'debit',
        description: 'lunch',
      },
    ]);

    const { data: acct } = await u.client
      .from('accounts')
      .select('current_balance_cents')
      .eq('id', u.accountId)
      .single();
    expect(acct?.current_balance_cents).toBe(5000 - 1234);

    await deleteUser(u.admin, u.id);
  });
});
