import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — receipts', () => {
  it('user A cannot read user B receipts', async () => {
    const a = await makeUserWithHousehold('Alice');
    const b = await makeUserWithHousehold('Bob');

    const { error } = await b.client.from('receipts').insert({
      household_id: b.householdId,
      uploaded_by: b.id,
      storage_path: `${b.householdId}/test.jpg`,
      mime_type: 'image/jpeg',
    });
    expect(error).toBeNull();

    const { data: aSees } = await a.client.from('receipts').select('id');
    expect(aSees).toEqual([]);

    const { data: bSees } = await b.client.from('receipts').select('id, storage_path');
    expect(bSees).toHaveLength(1);

    await deleteUser(a.admin, a.id);
    await deleteUser(b.admin, b.id);
  });
});
