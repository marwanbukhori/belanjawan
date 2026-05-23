import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUser, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — identity tables', () => {
  it('a user cannot read another user’s profile (unless co-member)', async () => {
    const a = await makeUser({ displayName: 'Alice' });
    const b = await makeUser({ displayName: 'Bob' });

    const { data, error } = await a.client
      .from('profiles')
      .select('id, display_name')
      .eq('id', b.id);

    expect(error).toBeNull();
    expect(data).toEqual([]); // empty, not an error — RLS hides the row

    await deleteUser(a.admin, a.id);
    await deleteUser(b.admin, b.id);
  });

  it('a user can read their own profile', async () => {
    const a = await makeUser({ displayName: 'Alice' });

    const { data, error } = await a.client
      .from('profiles')
      .select('id, display_name')
      .eq('id', a.id);

    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    expect(data?.[0]?.display_name).toBe('Alice');

    await deleteUser(a.admin, a.id);
  });
});
