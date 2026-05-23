# Belanjawan v0.2 — Recurring Transactions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let users define recurring transaction templates (e.g., RM 3,500 salary on the 25th of every month; RM 50 Netflix every month) and have them materialise into the `transactions` table automatically via a daily `pg_cron` job.

**Architecture:** A `recurring_rules` table stores the template (amount, account, category, member, direction, description) plus cadence (`daily | weekly | monthly | yearly`), `interval` (every N units), `next_run_at`, optional `end_at`, and `active` flag. A SQL function `materialise_recurring_due()` is scheduled via `pg_cron` to run nightly; it inserts a transaction for every active rule where `next_run_at <= now()` and bumps `next_run_at` to the next cadence step. Edits to materialised rows are normal transactions — the template is independent.

**Tech Stack:** Same as v0.1 / budgets — Next.js 16, Supabase Postgres + RLS, Zod, Vitest, Playwright.

**Out of scope:**
- Per-rule notifications when a transaction is materialised.
- Backfill UI (materialising historical transactions for a rule set up retroactively).
- Pause-and-resume (the `active` flag is binary on/off — no scheduled pause).

**Reference:** Spec at `docs/superpowers/specs/2026-05-23-malaysian-finance-app-design.md` (recurring section).

---

## File structure

```
supabase/migrations/
  └── 0007_recurring.sql                       # table + RLS + materialiser function + pg_cron schedule

web/src/
├── app/
│   └── app/
│       └── recurring/
│           ├── page.tsx                       # list
│           ├── new/page.tsx                   # create
│           └── [id]/edit/page.tsx             # edit / toggle / delete
├── lib/
│   └── recurring/
│       ├── queries.ts
│       ├── actions.ts
│       └── schema.ts
└── components/
    ├── recurring/
    │   ├── recurring-card.tsx
    │   └── recurring-form.tsx
    └── app-sidebar.tsx                        # MODIFY — add "Recurring" link

web/tests/
├── unit/
│   └── recurring-schema.test.ts
└── integration/
    └── rls-recurring.test.ts                  # RLS + materialiser correctness
```

---

## Task 1: Recurring schema + materialiser + pg_cron

**File:** `supabase/migrations/0007_recurring.sql`

- [ ] **Step 1: Enable `pg_cron` if not already** (Supabase local has it installed; the extension just needs to be created in the `extensions` schema):

The migration includes `create extension if not exists pg_cron with schema extensions;`.

- [ ] **Step 2: Write the migration**

```sql
-- supabase/migrations/0007_recurring.sql

create extension if not exists pg_cron with schema extensions;

create type public.recurring_cadence as enum ('daily', 'weekly', 'monthly', 'yearly');

create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  member_id uuid not null references public.profiles(id),
  amount_cents bigint not null check (amount_cents > 0),
  direction public.txn_direction not null,
  description text not null default '',
  notes text,
  cadence public.recurring_cadence not null,
  interval_n int not null default 1 check (interval_n >= 1),
  next_run_at timestamptz not null,
  end_at timestamptz,
  active boolean not null default true,
  last_materialised_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.recurring_rules (household_id);
create index on public.recurring_rules (active, next_run_at) where active = true;

-- RLS
alter table public.recurring_rules enable row level security;

create policy "recurring_rules: members readable"
  on public.recurring_rules for select
  using (household_id in (select public.user_household_ids()));

create policy "recurring_rules: adults writable"
  on public.recurring_rules for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "recurring_rules: adults updatable"
  on public.recurring_rules for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "recurring_rules: adults deletable"
  on public.recurring_rules for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- Materialiser function: insert one transaction per rule where next_run_at <= now()
-- and active is true. Bumps next_run_at by the cadence interval.
create or replace function public.materialise_recurring_due()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  inserted int := 0;
begin
  for r in
    select * from public.recurring_rules
    where active = true and next_run_at <= now()
    and (end_at is null or end_at > now())
    order by next_run_at asc
    limit 500
  loop
    -- Insert the transaction
    insert into public.transactions (
      household_id, account_id, category_id, member_id,
      amount_cents, direction, occurred_at, description,
      notes, is_business
    ) values (
      r.household_id, r.account_id, r.category_id, r.member_id,
      r.amount_cents, r.direction, r.next_run_at, r.description,
      r.notes, false
    );

    -- Bump next_run_at
    update public.recurring_rules
       set next_run_at = case r.cadence
             when 'daily'   then r.next_run_at + (r.interval_n || ' days')::interval
             when 'weekly'  then r.next_run_at + (r.interval_n || ' weeks')::interval
             when 'monthly' then r.next_run_at + (r.interval_n || ' months')::interval
             when 'yearly'  then r.next_run_at + (r.interval_n || ' years')::interval
           end,
           last_materialised_at = now(),
           updated_at = now()
     where id = r.id;

    inserted := inserted + 1;
  end loop;
  return inserted;
end;
$$;

-- Schedule it nightly at 02:00 UTC
select cron.schedule(
  'materialise_recurring_due_daily',
  '0 2 * * *',
  $$ select public.materialise_recurring_due(); $$
);
```

- [ ] **Step 3: Apply**

```bash
cd /Users/marwanbukhori/player1 && supabase db reset
```

Expected: 7 migrations applied (0001-0007 including the existing 0005/0006), seed re-run, and pg_cron schedules.

- [ ] **Step 4: Verify the cron schedule**

```bash
PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -c "select jobname, schedule from cron.job;"
```

Expected: one row, `materialise_recurring_due_daily | 0 2 * * *`. If `psql` isn't available, skip and trust the reset's success.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/0007_recurring.sql
git commit -m "feat(db): recurring_rules table + RLS + materialiser + pg_cron

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Integration test — RLS + materialiser correctness

**File:** `web/tests/integration/rls-recurring.test.ts`

- [ ] **Step 1: Write the test**

```ts
import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — recurring_rules + materialiser', () => {
  it('user A cannot read user B’s recurring rules', async () => {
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
    const { data: rule } = await u.admin
      .from('recurring_rules')
      .select('next_run_at, last_materialised_at')
      .single();
    const nextRun = new Date(rule!.next_run_at);
    expect(nextRun.getTime()).toBeGreaterThan(Date.now() + 27 * 86_400_000); // at least 27 days
    expect(rule!.last_materialised_at).not.toBeNull();

    await deleteUser(u.admin, u.id);
  });
});
```

- [ ] **Step 2: Run**

```bash
cd /Users/marwanbukhori/player1/web && pnpm test:integration
```

Expected: 7 tests pass (5 existing + 2 new).

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/tests/integration/rls-recurring.test.ts
git commit -m "test(rls): recurring rules isolation + materialiser correctness

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Recurring Zod schema

**Files:** `web/src/lib/recurring/schema.ts`, `web/tests/unit/recurring-schema.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Implement `web/src/lib/recurring/schema.ts`**

```ts
import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = z.string().regex(uuidRegex, 'Invalid UUID');

export const recurringInputSchema = z.object({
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
  direction: z.enum(['debit', 'credit']),
  account_id: uuid,
  category_id: uuid,
  description: z.string().max(200).default(''),
  notes: z.string().max(2000).optional().default(''),
  cadence: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  interval_n: z.coerce.number().int().min(1),
  next_run_at: z.coerce.date(),
  end_at: z.coerce.date().optional().nullable(),
});

export type RecurringInput = z.infer<typeof recurringInputSchema>;
```

- [ ] **Step 3: Run** `pnpm test` — expect all green (24 + 5 new = 29).

- [ ] **Step 4: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(recurring): zod schema + unit tests

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Recurring queries

**File:** `web/src/lib/recurring/queries.ts`

- [ ] **Step 1: Write**

```ts
import { createClient } from '@/lib/supabase/server';

export type RecurringRuleRow = {
  id: string;
  amount_cents: number;
  direction: 'debit' | 'credit';
  description: string;
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval_n: number;
  next_run_at: string;
  end_at: string | null;
  active: boolean;
  category: { id: string; name: string; icon: string | null } | null;
  account: { id: string; name: string } | null;
};

export async function listRecurringRules(): Promise<RecurringRuleRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('recurring_rules')
    .select(`
      id, amount_cents, direction, description, cadence, interval_n,
      next_run_at, end_at, active,
      category:categories ( id, name, icon ),
      account:accounts ( id, name )
    `)
    .order('next_run_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as RecurringRuleRow[];
}

export async function getRecurringRule(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('recurring_rules')
    .select('id, account_id, category_id, member_id, amount_cents, direction, description, notes, cadence, interval_n, next_run_at, end_at, active')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}
```

- [ ] **Step 2: Compile check** `pnpm tsc --noEmit`.

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/lib/recurring/queries.ts
git commit -m "feat(recurring): list + get queries

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Recurring actions

**File:** `web/src/lib/recurring/actions.ts`

- [ ] **Step 1: Write**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { recurringInputSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';
import { getCurrentHousehold } from '@/lib/households/queries';

function parse(formData: FormData) {
  return recurringInputSchema.safeParse({
    amount: String(formData.get('amount') ?? ''),
    direction: String(formData.get('direction') ?? 'debit'),
    account_id: String(formData.get('account_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    description: String(formData.get('description') ?? ''),
    notes: String(formData.get('notes') ?? ''),
    cadence: String(formData.get('cadence') ?? 'monthly'),
    interval_n: String(formData.get('interval_n') ?? '1'),
    next_run_at: String(formData.get('next_run_at') ?? new Date().toISOString()),
    end_at: String(formData.get('end_at') ?? '') || undefined,
  });
}

export async function createRecurringAction(formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  const { error } = await supabase.from('recurring_rules').insert({
    household_id: household.id,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    member_id: user.id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    direction: parsed.data.direction,
    description: parsed.data.description,
    notes: parsed.data.notes || null,
    cadence: parsed.data.cadence,
    interval_n: parsed.data.interval_n,
    next_run_at: parsed.data.next_run_at.toISOString(),
    end_at: parsed.data.end_at?.toISOString() ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath('/app/recurring');
  redirect('/app/recurring');
}

export async function updateRecurringAction(id: string, formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const supabase = await createClient();
  const { error } = await supabase
    .from('recurring_rules')
    .update({
      account_id: parsed.data.account_id,
      category_id: parsed.data.category_id,
      amount_cents: parseMyrToCents(parsed.data.amount),
      direction: parsed.data.direction,
      description: parsed.data.description,
      notes: parsed.data.notes || null,
      cadence: parsed.data.cadence,
      interval_n: parsed.data.interval_n,
      next_run_at: parsed.data.next_run_at.toISOString(),
      end_at: parsed.data.end_at?.toISOString() ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/app/recurring');
  redirect('/app/recurring');
}

export async function toggleRecurringActiveAction(id: string, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('recurring_rules')
    .update({ active, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/app/recurring');
}

export async function deleteRecurringAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('recurring_rules').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/app/recurring');
}
```

- [ ] **Step 2: Compile check** `pnpm tsc --noEmit`.

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/lib/recurring/actions.ts
git commit -m "feat(recurring): create / update / toggle / delete actions

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: RecurringCard

**File:** `web/src/components/recurring/recurring-card.tsx`

- [ ] **Step 1: Write**

```tsx
import Link from 'next/link';
import { formatCentsAsMyr } from '@/lib/money';
import type { RecurringRuleRow } from '@/lib/recurring/queries';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const cadenceLabel: Record<RecurringRuleRow['cadence'], string> = {
  daily: 'day',
  weekly: 'week',
  monthly: 'month',
  yearly: 'year',
};

export function RecurringCard({ r }: { r: RecurringRuleRow }) {
  const isCredit = r.direction === 'credit';
  const nextRun = new Date(r.next_run_at);
  const overdue = nextRun.getTime() < Date.now() && r.active;
  const cadenceText = r.interval_n === 1
    ? `Every ${cadenceLabel[r.cadence]}`
    : `Every ${r.interval_n} ${cadenceLabel[r.cadence]}s`;

  return (
    <Link href={`/app/recurring/${r.id}/edit`} className="block">
      <Card className="hover:bg-accent/40 transition-colors">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg shrink-0">{r.category?.icon ?? '🔁'}</span>
              <p className="font-medium truncate">{r.description || (r.category?.name ?? 'Recurring')}</p>
            </div>
            <span className={isCredit ? 'text-emerald-400 font-medium tabular-nums shrink-0' : 'font-medium tabular-nums shrink-0'}>
              {isCredit ? '+' : '−'} {formatCentsAsMyr(r.amount_cents)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="truncate">{cadenceText} · {r.category?.name} · {r.account?.name}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              {overdue && <Badge variant="destructive" className="text-[10px] py-0">Due</Badge>}
              {!r.active && <Badge variant="secondary" className="text-[10px] py-0">Paused</Badge>}
              <span>Next: {nextRun.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/components/recurring/recurring-card.tsx
git commit -m "feat(recurring): card with cadence + due-badge + paused-state

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: RecurringForm

**File:** `web/src/components/recurring/recurring-form.tsx`

- [ ] **Step 1: Write**

```tsx
'use client';

import { useState, useTransition } from 'react';
import { createRecurringAction, updateRecurringAction } from '@/lib/recurring/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

type Account = { id: string; name: string; kind: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

type RecurringEditable = {
  id?: string;
  amount_cents?: number;
  direction?: 'debit' | 'credit';
  account_id?: string | null;
  category_id?: string | null;
  description?: string;
  cadence?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval_n?: number;
  next_run_at?: string;
};

function isoToLocalDate(iso?: string) {
  if (!iso) return new Date().toISOString().slice(0, 10);
  return new Date(iso).toISOString().slice(0, 10);
}

export function RecurringForm({
  accounts,
  categories,
  initial,
}: {
  accounts: Account[];
  categories: Category[];
  initial?: RecurringEditable;
}) {
  const [pending, startTransition] = useTransition();
  const [direction, setDirection] = useState<'debit' | 'credit'>(initial?.direction ?? 'debit');
  const [accountId, setAccountId] = useState<string>(initial?.account_id ?? accounts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState<string>(initial?.category_id ?? '');
  const [cadence, setCadence] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>(initial?.cadence ?? 'monthly');

  const filteredCategories = categories.filter((c) =>
    direction === 'credit' ? c.kind === 'income' : c.kind === 'expense',
  );
  const isEdit = Boolean(initial?.id);

  return (
    <form
      action={(formData) => {
        formData.set('direction', direction);
        formData.set('account_id', accountId);
        formData.set('category_id', categoryId);
        formData.set('cadence', cadence);
        // Ensure next_run_at is ISO
        const raw = String(formData.get('next_run_at') ?? '');
        if (raw && raw.length === 10) formData.set('next_run_at', `${raw}T00:00:00.000Z`);
        startTransition(async () => {
          const result = isEdit && initial?.id
            ? await updateRecurringAction(initial.id, formData)
            : await createRecurringAction(formData);
          if (result?.error) toast.error(result.error);
        });
      }}
      className="space-y-4 max-w-md"
    >
      <div className="flex gap-2">
        <Button
          type="button"
          variant={direction === 'debit' ? 'default' : 'outline'}
          onClick={() => setDirection('debit')}
          className="flex-1"
        >
          Expense
        </Button>
        <Button
          type="button"
          variant={direction === 'credit' ? 'default' : 'outline'}
          onClick={() => setDirection('credit')}
          className="flex-1"
        >
          Income
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount (MYR)</Label>
        <Input
          id="amount"
          name="amount"
          inputMode="decimal"
          required
          defaultValue={initial?.amount_cents != null ? (initial.amount_cents / 100).toFixed(2) : ''}
          placeholder="50.00"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input id="description" name="description" defaultValue={initial?.description ?? ''} placeholder="e.g. Netflix" />
      </div>

      <div className="space-y-2">
        <Label>Account</Label>
        <Select value={accountId} onValueChange={setAccountId}>
          <SelectTrigger><SelectValue placeholder="Choose account" /></SelectTrigger>
          <SelectContent>
            {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger><SelectValue placeholder="Choose category" /></SelectTrigger>
          <SelectContent>
            {filteredCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon ? `${c.icon}  ` : ''}{c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="interval_n">Every</Label>
          <Input
            id="interval_n"
            name="interval_n"
            type="number"
            min={1}
            defaultValue={initial?.interval_n ?? 1}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Cadence</Label>
          <Select value={cadence} onValueChange={(v) => setCadence(v as typeof cadence)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Day(s)</SelectItem>
              <SelectItem value="weekly">Week(s)</SelectItem>
              <SelectItem value="monthly">Month(s)</SelectItem>
              <SelectItem value="yearly">Year(s)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="next_run_at">First run on</Label>
        <Input
          id="next_run_at"
          name="next_run_at"
          type="date"
          required
          defaultValue={isoToLocalDate(initial?.next_run_at)}
        />
      </div>

      <Button type="submit" disabled={pending || !accountId || !categoryId} className="w-full">
        {pending ? 'Saving…' : (isEdit ? 'Update rule' : 'Create rule')}
      </Button>
    </form>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/components/recurring/recurring-form.tsx
git commit -m "feat(recurring): shared add/edit form

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Recurring list page

**File:** `web/src/app/app/recurring/page.tsx`

- [ ] **Step 1: Write**

```tsx
import Link from 'next/link';
import { listRecurringRules } from '@/lib/recurring/queries';
import { RecurringCard } from '@/components/recurring/recurring-card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function RecurringPage() {
  const rules = await listRecurringRules();

  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Recurring</h1>
        <Button asChild>
          <Link href="/app/recurring/new">Add</Link>
        </Button>
      </div>

      {rules.length === 0 ? (
        <div className="text-center text-muted-foreground py-12 border border-dashed rounded-md">
          <p>No recurring rules yet.</p>
          <p className="text-sm mt-1">Set up subscriptions, salary, or any predictable transaction.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rules.map((r) => <RecurringCard key={r.id} r={r} />)}
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/app/app/recurring/
git commit -m "feat(recurring): list page

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 9: Recurring new page

**File:** `web/src/app/app/recurring/new/page.tsx`

- [ ] **Step 1: Write**

```tsx
import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { RecurringForm } from '@/components/recurring/recurring-form';

export const dynamic = 'force-dynamic';

export default async function NewRecurringPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);
  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">New recurring rule</h1>
      <RecurringForm accounts={accounts as never} categories={categories as never} />
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/app/app/recurring/new/
git commit -m "feat(recurring): create page

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 10: Recurring edit page (with toggle + delete)

**File:** `web/src/app/app/recurring/[id]/edit/page.tsx`

- [ ] **Step 1: Write**

```tsx
import { notFound, redirect } from 'next/navigation';
import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { getRecurringRule } from '@/lib/recurring/queries';
import { deleteRecurringAction, toggleRecurringActiveAction } from '@/lib/recurring/actions';
import { RecurringForm } from '@/components/recurring/recurring-form';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function EditRecurringPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [rule, accounts, categories] = await Promise.all([
    getRecurringRule(id).catch(() => null),
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);
  if (!rule) notFound();

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-md">
      <h1 className="text-2xl font-semibold">Edit recurring rule</h1>

      <RecurringForm
        accounts={accounts as never}
        categories={categories as never}
        initial={{
          id: rule.id,
          amount_cents: rule.amount_cents,
          direction: rule.direction as 'debit' | 'credit',
          account_id: rule.account_id,
          category_id: rule.category_id,
          description: rule.description,
          cadence: rule.cadence as 'daily' | 'weekly' | 'monthly' | 'yearly',
          interval_n: rule.interval_n,
          next_run_at: rule.next_run_at,
        }}
      />

      <div className="flex gap-2 flex-wrap">
        <form
          action={async () => {
            'use server';
            await toggleRecurringActiveAction(id, !rule.active);
          }}
        >
          <Button type="submit" variant="secondary">
            {rule.active ? 'Pause rule' : 'Resume rule'}
          </Button>
        </form>

        <form
          action={async () => {
            'use server';
            await deleteRecurringAction(id);
            redirect('/app/recurring');
          }}
        >
          <Button type="submit" variant="destructive">Delete rule</Button>
        </form>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Build check** `pnpm build`.

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/app/app/recurring/
git commit -m "feat(recurring): edit page with toggle + delete

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 11: Add Recurring to sidebar nav

**File:** `web/src/components/app-sidebar.tsx`

- [ ] **Step 1: Add new entry**

In the "Money" group, insert a "Recurring" item between Transactions and Accounts (or wherever it fits). Use the `Repeat` icon from lucide-react.

```tsx
import { LayoutDashboard, ArrowLeftRight, Repeat, Wallet, Target, Settings2 } from 'lucide-react';
// Money group items list:
// { title: 'Recurring', url: '/app/recurring', icon: Repeat },
```

- [ ] **Step 2: Build check** `pnpm build`.

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/components/app-sidebar.tsx
git commit -m "feat(nav): add Recurring to sidebar

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 12: E2E test for recurring

**File:** `web/tests/e2e/recurring.spec.ts`

- [ ] **Step 1: Write**

```ts
import { test, expect } from '@playwright/test';

test('user can create a recurring rule', async ({ page }) => {
  const email = `e2e-recur-${Date.now()}@belanjawan.test`;
  const password = 'password123';

  await page.goto('/auth/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/onboarding(\/|$)/);
  await page.getByRole('link', { name: /create a household/i }).click();
  await page.getByLabel(/household name/i).fill('Recur E2E');
  await page.getByRole('button', { name: /create household/i }).click();

  await expect(page).toHaveURL(/\/app(\/|$)/);

  await page.goto('/app/recurring');
  await page.getByRole('link', { name: /^add$/i }).click();
  await expect(page).toHaveURL(/\/app\/recurring\/new$/);

  await page.getByLabel(/amount/i).fill('50.00');
  await page.getByLabel(/description/i).fill('Netflix');

  // Account, category — pick first option in each combobox
  const combos = page.getByRole('combobox');
  await combos.nth(0).click();
  await page.getByRole('option').first().click();
  await combos.nth(1).click();
  await page.getByRole('option').first().click();
  // Cadence stays default monthly.

  // Date picker — leave default (today).

  await page.getByRole('button', { name: /create rule/i }).click();

  await expect(page).toHaveURL(/\/app\/recurring$/);
  await expect(page.getByText('Netflix')).toBeVisible();
  await expect(page.getByText('RM 50.00')).toBeVisible();
});
```

- [ ] **Step 2: Run** `pnpm test:e2e` — expect 3 specs total pass.

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/tests/e2e/recurring.spec.ts
git commit -m "test(e2e): recurring rule creation

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Done — final state

After all 12 tasks:
- `recurring_rules` table with RLS + pg_cron-scheduled materialiser.
- `/app/recurring` list, `/app/recurring/new`, `/app/recurring/[id]/edit` (with pause + delete).
- Sidebar nav under Money.
- 5 new unit tests, 2 new integration tests (RLS + materialiser), 1 new E2E.

## Self-review

**Spec coverage:**
- `recurring_rules` schema with template fields + cadence + interval + next_run_at — Task 1. ✓
- Daily cron materialiser — Task 1 (`pg_cron` schedule). ✓
- Edits to materialised rows independent of template — implicit; we just insert transactions, no FK back. ✓
- Active/pause flag — schema column + UI button (Task 10). ✓

**Placeholders:** none. All commands and code are runnable.

**Type consistency:** `RecurringRuleRow`, `RecurringInput`, `createRecurringAction`, `updateRecurringAction`, `toggleRecurringActiveAction`, `deleteRecurringAction`, `listRecurringRules`, `getRecurringRule` — used consistently. Column names (`amount_cents`, `direction`, `cadence`, `interval_n`, `next_run_at`, `end_at`, `active`, `last_materialised_at`) match the migration.

**Mobile responsive:** form grid uses `grid-cols-2` for the cadence/interval pair (acceptable at 375px); list grid is single column on mobile, 2 columns on md+. Cards use truncate + shrink-0 on amount/badge — good.
