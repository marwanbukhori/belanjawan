import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — recurring_rules + materialiser', () => {
  it('user A cannot read user B\'s recurring rules', async () => {
    const a = await makeUserWithHousehold('Alice');
    const b = await makeUserWithHousehold('Bob');

    const { data: cat } = await b.admin
      .from('categories')
      .select('id')
      .is('household_id', null)
      .limit(1)
      .single();

    const future = new Date(Date.now() + 86_400_000).toISOString();
    const { error } = await b.client.from('recurring_rules').insert({
      household_id: b.householdId,
      account_id: b.accountId,
      category_id: cat!.id,
      member_id: b.id,
      amount_cents: 350000,
      direction: 'credit',
      description: 'Salary',
      cadence: 'monthly',
      interval_n: 1,
      next_run_at: future,
    });
    expect(error).toBeNull();

    const { data: aSeesBob } = await a.client.from('recurring_rules').select('id');
    expect(aSeesBob).toEqual([]);

    const { data: bOwn } = await b.client.from('recurring_rules').select('id, description');
    expect(bOwn).toHaveLength(1);
    expect(bOwn?.[0]?.description).toBe('Salary');

    await deleteUser(a.admin, a.id);
    await deleteUser(b.admin, b.id);
  });

  it('materialise_recurring_due() inserts a transaction and bumps next_run_at', async () => {
    const u = await makeUserWithHousehold('Carol');
    const { data: cat } = await u.admin
      .from('categories')
      .select('id')
      .is('household_id', null)
      .limit(1)
      .single();

    // Rule due in the past
    const past = new Date(Date.now() - 60_000).toISOString();
    await u.admin.from('recurring_rules').insert({
      household_id: u.householdId,
      account_id: u.accountId,
      category_id: cat!.id,
      member_id: u.id,
      amount_cents: 50000,
      direction: 'debit',
      description: 'Netflix',
      cadence: 'monthly',
      interval_n: 1,
      next_run_at: past,
    });

    // Run the materialiser
    const { error: rpcErr } = await u.admin.rpc('materialise_recurring_due');
    expect(rpcErr).toBeNull();

    // Transaction should exist
    const { data: txns } = await u.admin
      .from('transactions')
      .select('id, amount_cents, description')
      .eq('household_id', u.householdId);
    expect(txns).toHaveLength(1);
    expect(txns?.[0]?.description).toBe('Netflix');
    expect(txns?.[0]?.amount_cents).toBe(50000);

    // next_run_at should be ~1 month in the future
    const { data: rules, error: ruleErr } = await u.admin
      .from('recurring_rules')
      .select('next_run_at, last_materialised_at')
      .eq('household_id', u.householdId);
    expect(ruleErr).toBeNull();
    expect(rules).toHaveLength(1);
    const rule = rules![0];
    const nextRun = new Date(rule!.next_run_at);
    expect(nextRun.getTime()).toBeGreaterThan(Date.now() + 27 * 86_400_000); // at least 27 days
    expect(rule.last_materialised_at).not.toBeNull();

    await deleteUser(u.admin, u.id);
  });
});
