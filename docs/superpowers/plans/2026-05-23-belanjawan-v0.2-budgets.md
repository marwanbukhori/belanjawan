# Belanjawan v0.2 — Budgets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a household create monthly or yearly budgets per category (or household-wide / per-member) and see live progress against actual spending. Adds a Budgets page and a Budgets widget on the dashboard.

**Architecture:** A single new `budgets` table with the same RLS shape as other money tables. "Spent this period" is computed in TypeScript by querying `transactions` aggregated by category, member, and date window — no triggers, no materialised views in v0.2 (we'll optimise to a view in v0.3 if needed). New Next.js route at `/app/budgets`, plus a top-3-budgets widget injected into the dashboard at `/app`.

**Tech Stack:** Same as v0.1 — Next.js 16 App Router, Supabase Postgres with RLS, Zod, Vitest, Playwright.

**Out of scope (later plans):**
- Budget rollover (unused balance carries to next period).
- Notifications when nearing budget limit.
- Yearly budgets that auto-prorate by month.
- Recurring transactions (v0.2 separate plan).
- Receipts + OCR (v0.2 separate plan).

**Reference:** [`docs/superpowers/specs/2026-05-23-malaysian-finance-app-design.md`](../specs/2026-05-23-malaysian-finance-app-design.md) — see the `budgets` table definition and the Budgets section under "5. Data model".

---

## File structure introduced by this plan

```
supabase/migrations/
  └── 0005_budgets.sql                          # budgets table + RLS

web/src/
├── app/
│   └── app/
│       ├── budgets/
│       │   ├── page.tsx                        # list with progress + add CTA
│       │   ├── new/page.tsx                    # create budget
│       │   └── [id]/edit/page.tsx              # edit budget
│       └── page.tsx                            # dashboard — modify to include widget
├── lib/
│   └── budgets/
│       ├── queries.ts                          # listBudgetsWithProgress
│       ├── actions.ts                          # create / update / delete
│       └── schema.ts                           # zod schema
└── components/
    ├── budgets/
    │   ├── budget-card.tsx                     # one budget row with progress bar
    │   ├── budget-form.tsx                     # shared add/edit form
    │   └── budget-progress-widget.tsx          # dashboard top-3 widget
    └── app-sidebar.tsx                         # MODIFY — add "Budgets" link

web/tests/
├── unit/
│   └── budgets-schema.test.ts
└── integration/
    └── rls-budgets.test.ts
```

---

## Task 1: Budgets schema migration

**File to create:** `supabase/migrations/0005_budgets.sql`

- [ ] **Step 1: Write the migration**

```sql
-- supabase/migrations/0005_budgets.sql

create type public.budget_period as enum ('month', 'year');

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade, -- null = household-wide total
  member_id uuid references public.profiles(id) on delete cascade,     -- null = whole household
  period_unit public.budget_period not null default 'month',
  amount_cents bigint not null check (amount_cents > 0),
  effective_from date not null default current_date,
  effective_to date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.budgets (household_id);
create index on public.budgets (household_id, active) where active = true;

-- RLS
alter table public.budgets enable row level security;

create policy "budgets: members readable"
  on public.budgets for select
  using (household_id in (select public.user_household_ids()));

create policy "budgets: adults writable"
  on public.budgets for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "budgets: adults updatable"
  on public.budgets for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "budgets: adults deletable"
  on public.budgets for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );
```

- [ ] **Step 2: Apply locally**

```bash
cd /Users/marwanbukhori/player1 && supabase db reset
```

Expected: 5 migrations applied (0001–0005) plus seed.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0005_budgets.sql
git commit -m "feat(db): budgets table + RLS

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Integration test for budgets RLS

**File to create:** `web/tests/integration/rls-budgets.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — budgets', () => {
  it('user A cannot read user B’s budgets', async () => {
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
```

- [ ] **Step 2: Run, expect pass**

```bash
cd /Users/marwanbukhori/player1/web && pnpm test:integration
```

Expected: 5 tests pass total (2 identity + 2 money + 1 budgets).

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/tests/integration/rls-budgets.test.ts
git commit -m "test(rls): budgets isolation between households

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Budget Zod schema

**Files to create:**
- `web/src/lib/budgets/schema.ts`
- `web/tests/unit/budgets-schema.test.ts`

- [ ] **Step 1: Write the failing test `web/tests/unit/budgets-schema.test.ts`**

```ts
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
```

- [ ] **Step 2: Run, expect fail**

```bash
cd /Users/marwanbukhori/player1/web && pnpm test
```

Expected: 6 failures (module not found).

- [ ] **Step 3: Implement `web/src/lib/budgets/schema.ts`**

```ts
import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

const uuid = z.string().uuid();
const optionalUuid = z
  .string()
  .transform((v) => v.trim())
  .refine((v) => v === '' || uuid.safeParse(v).success, 'Invalid UUID')
  .transform((v) => (v === '' ? null : v));

export const budgetInputSchema = z.object({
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
  period_unit: z.enum(['month', 'year']),
  category_id: optionalUuid,
  member_id: optionalUuid,
});

export type BudgetInput = z.infer<typeof budgetInputSchema>;
```

- [ ] **Step 4: Run, expect green**

```bash
pnpm test
```

Expected: all 6 new tests pass + the previously existing 18 = 24 tests.

- [ ] **Step 5: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(budgets): zod schema + unit tests

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Budgets queries (list + progress)

**File to create:** `web/src/lib/budgets/queries.ts`

- [ ] **Step 1: Write the queries**

```ts
import { createClient } from '@/lib/supabase/server';

export type BudgetWithProgress = {
  id: string;
  amount_cents: number;
  period_unit: 'month' | 'year';
  active: boolean;
  category: { id: string; name: string; icon: string | null } | null;
  member: { id: string; display_name: string } | null;
  spent_cents: number;
  period_start: string; // ISO date
  period_end: string;   // ISO date (exclusive)
};

function currentPeriodWindow(period: 'month' | 'year', now = new Date()) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  if (period === 'month') {
    const start = new Date(Date.UTC(y, m, 1));
    const end = new Date(Date.UTC(y, m + 1, 1));
    return { start, end };
  }
  const start = new Date(Date.UTC(y, 0, 1));
  const end = new Date(Date.UTC(y + 1, 0, 1));
  return { start, end };
}

export async function listBudgetsWithProgress(): Promise<BudgetWithProgress[]> {
  const supabase = await createClient();

  const { data: budgets, error } = await supabase
    .from('budgets')
    .select(`
      id, amount_cents, period_unit, active, category_id, member_id,
      category:categories ( id, name, icon ),
      member:profiles ( id, display_name )
    `)
    .eq('active', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!budgets || budgets.length === 0) return [];

  // For each budget, sum debit transactions in the current period window.
  // Group fetches by (period_unit) to minimise queries.
  const out: BudgetWithProgress[] = [];

  for (const b of budgets) {
    const { start, end } = currentPeriodWindow(b.period_unit as 'month' | 'year');

    let q = supabase
      .from('transactions')
      .select('amount_cents', { count: 'exact', head: false })
      .eq('direction', 'debit')
      .gte('occurred_at', start.toISOString())
      .lt('occurred_at', end.toISOString());

    if (b.category_id) q = q.eq('category_id', b.category_id);
    if (b.member_id) q = q.eq('member_id', b.member_id);

    const { data: txns, error: txErr } = await q;
    if (txErr) throw txErr;
    const spent = (txns ?? []).reduce((sum, t) => sum + (t.amount_cents ?? 0), 0);

    out.push({
      id: b.id,
      amount_cents: b.amount_cents,
      period_unit: b.period_unit as 'month' | 'year',
      active: b.active,
      category: (b.category ?? null) as BudgetWithProgress['category'],
      member: (b.member ?? null) as BudgetWithProgress['member'],
      spent_cents: spent,
      period_start: start.toISOString().slice(0, 10),
      period_end: end.toISOString().slice(0, 10),
    });
  }

  return out;
}

export async function getBudget(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('budgets')
    .select('id, amount_cents, period_unit, active, category_id, member_id')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}
```

- [ ] **Step 2: TypeScript compile check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/lib/budgets/queries.ts
git commit -m "feat(budgets): list query with current-period spent

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Budgets server actions

**File to create:** `web/src/lib/budgets/actions.ts`

- [ ] **Step 1: Write the actions**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { budgetInputSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';
import { getCurrentHousehold } from '@/lib/households/queries';

function parse(formData: FormData) {
  return budgetInputSchema.safeParse({
    amount: String(formData.get('amount') ?? ''),
    period_unit: String(formData.get('period_unit') ?? 'month'),
    category_id: String(formData.get('category_id') ?? ''),
    member_id: String(formData.get('member_id') ?? ''),
  });
}

export async function createBudgetAction(formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  const { error } = await supabase.from('budgets').insert({
    household_id: household.id,
    category_id: parsed.data.category_id,
    member_id: parsed.data.member_id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    period_unit: parsed.data.period_unit,
  });
  if (error) return { error: error.message };

  revalidatePath('/app/budgets');
  revalidatePath('/app');
  redirect('/app/budgets');
}

export async function updateBudgetAction(id: string, formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('budgets')
    .update({
      category_id: parsed.data.category_id,
      member_id: parsed.data.member_id,
      amount_cents: parseMyrToCents(parsed.data.amount),
      period_unit: parsed.data.period_unit,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/app/budgets');
  revalidatePath('/app');
  redirect('/app/budgets');
}

export async function deleteBudgetAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/app/budgets');
  revalidatePath('/app');
}
```

- [ ] **Step 2: TypeScript check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/lib/budgets/actions.ts
git commit -m "feat(budgets): create / update / delete server actions

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: BudgetCard component (one row with progress bar)

**File to create:** `web/src/components/budgets/budget-card.tsx`

- [ ] **Step 1: Write the component**

```tsx
import Link from 'next/link';
import { formatCentsAsMyr } from '@/lib/money';
import type { BudgetWithProgress } from '@/lib/budgets/queries';
import { Card, CardContent } from '@/components/ui/card';

export function BudgetCard({ b }: { b: BudgetWithProgress }) {
  const pct = b.amount_cents > 0 ? Math.min(100, (b.spent_cents / b.amount_cents) * 100) : 0;
  const over = b.spent_cents > b.amount_cents;
  const label = b.category?.name ?? 'Whole household';
  const periodLabel = b.period_unit === 'month' ? 'this month' : 'this year';

  return (
    <Link href={`/app/budgets/${b.id}/edit`} className="block">
      <Card className="hover:bg-accent/40 transition-colors">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg shrink-0">{b.category?.icon ?? '📊'}</span>
              <span className="font-medium truncate">{label}</span>
              {b.member && (
                <span className="text-xs text-muted-foreground truncate">· {b.member.display_name}</span>
              )}
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{periodLabel}</span>
          </div>

          <div className="h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className={over ? 'h-full bg-destructive' : 'h-full bg-primary'}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className={over ? 'text-destructive font-medium' : 'text-muted-foreground'}>
              {formatCentsAsMyr(b.spent_cents)} / {formatCentsAsMyr(b.amount_cents)}
            </span>
            <span className={over ? 'text-destructive font-medium' : 'text-muted-foreground'}>
              {pct.toFixed(0)}%
            </span>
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
git add web/src/components/budgets/budget-card.tsx
git commit -m "feat(budgets): budget card with progress bar

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: BudgetForm (shared add/edit form)

**File to create:** `web/src/components/budgets/budget-form.tsx`

- [ ] **Step 1: Write the component**

```tsx
'use client';

import { useState, useTransition } from 'react';
import { createBudgetAction, updateBudgetAction } from '@/lib/budgets/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

type Category = { id: string; name: string; icon: string | null; kind: string };
type Member = { user_id: string; display_name: string };

const UNSCOPED = '__none__';

type BudgetEditable = {
  id?: string;
  amount_cents?: number;
  period_unit?: 'month' | 'year';
  category_id?: string | null;
  member_id?: string | null;
};

export function BudgetForm({
  categories,
  members,
  initial,
}: {
  categories: Category[];
  members: Member[];
  initial?: BudgetEditable;
}) {
  const [pending, startTransition] = useTransition();
  const [periodUnit, setPeriodUnit] = useState<'month' | 'year'>(initial?.period_unit ?? 'month');
  const [categoryId, setCategoryId] = useState<string>(initial?.category_id ?? UNSCOPED);
  const [memberId, setMemberId] = useState<string>(initial?.member_id ?? UNSCOPED);

  const expenseCategories = categories.filter((c) => c.kind === 'expense');
  const isEdit = Boolean(initial?.id);

  return (
    <form
      action={(formData) => {
        formData.set('period_unit', periodUnit);
        formData.set('category_id', categoryId === UNSCOPED ? '' : categoryId);
        formData.set('member_id', memberId === UNSCOPED ? '' : memberId);
        startTransition(async () => {
          const result = isEdit && initial?.id
            ? await updateBudgetAction(initial.id, formData)
            : await createBudgetAction(formData);
          if (result?.error) toast.error(result.error);
        });
      }}
      className="space-y-4 max-w-md"
    >
      <div className="space-y-2">
        <Label htmlFor="amount">Amount (MYR)</Label>
        <Input
          id="amount"
          name="amount"
          inputMode="decimal"
          placeholder="500.00"
          required
          defaultValue={
            initial?.amount_cents != null ? (initial.amount_cents / 100).toFixed(2) : ''
          }
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <Label>Period</Label>
        <Select value={periodUnit} onValueChange={(v) => v && setPeriodUnit(v as 'month' | 'year')}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="month">Monthly</SelectItem>
            <SelectItem value="year">Yearly</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={(v) => v && setCategoryId(v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSCOPED}>Whole household (total)</SelectItem>
            {expenseCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon ? `${c.icon}  ` : ''}{c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Member</Label>
        <Select value={memberId} onValueChange={(v) => v && setMemberId(v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={UNSCOPED}>Whole household</SelectItem>
            {members.map((m) => (
              <SelectItem key={m.user_id} value={m.user_id}>{m.display_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Saving…' : (isEdit ? 'Update budget' : 'Create budget')}
      </Button>
    </form>
  );
}
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/components/budgets/budget-form.tsx
git commit -m "feat(budgets): shared add/edit form

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Helper to list household members for the form

**File to modify:** `web/src/lib/households/queries.ts` (add `listHouseholdMembers`)

- [ ] **Step 1: Append to `web/src/lib/households/queries.ts`**

```ts
export async function listHouseholdMembers() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('household_members')
    .select('user_id, profiles ( display_name )')
    .order('joined_at');
  if (error) throw error;
  return (data ?? []).map((row) => ({
    user_id: row.user_id as string,
    display_name: (row.profiles as { display_name?: string } | null)?.display_name ?? 'Member',
  }));
}
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/lib/households/queries.ts
git commit -m "feat(households): listHouseholdMembers query helper

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 9: Budgets list page

**File to create:** `web/src/app/app/budgets/page.tsx`

- [ ] **Step 1: Write the page**

```tsx
import Link from 'next/link';
import { listBudgetsWithProgress } from '@/lib/budgets/queries';
import { BudgetCard } from '@/components/budgets/budget-card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function BudgetsPage() {
  const budgets = await listBudgetsWithProgress();

  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Budgets</h1>
        <Link href="/app/budgets/new">
          <Button>Add</Button>
        </Link>
      </div>

      {budgets.length === 0 ? (
        <div className="text-center text-muted-foreground py-12 border border-dashed rounded-md">
          <p>No budgets yet.</p>
          <p className="text-sm mt-1">Create one to start tracking against actual spending.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {budgets.map((b) => <BudgetCard key={b.id} b={b} />)}
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 2: Build check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm build
```

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/app/app/budgets/
git commit -m "feat(budgets): list page

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 10: New budget page

**File to create:** `web/src/app/app/budgets/new/page.tsx`

- [ ] **Step 1: Write the page**

```tsx
import { listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { listHouseholdMembers } from '@/lib/households/queries';
import { BudgetForm } from '@/components/budgets/budget-form';

export const dynamic = 'force-dynamic';

export default async function NewBudgetPage() {
  const [categories, members] = await Promise.all([
    listCategoriesForCurrentHousehold(),
    listHouseholdMembers(),
  ]);

  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">New budget</h1>
      <BudgetForm categories={categories as never} members={members} />
    </main>
  );
}
```

- [ ] **Step 2: Compile check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/app/app/budgets/new/
git commit -m "feat(budgets): create page

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 11: Edit budget page (with delete)

**File to create:** `web/src/app/app/budgets/[id]/edit/page.tsx`

- [ ] **Step 1: Write the page**

```tsx
import { notFound } from 'next/navigation';
import { listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { listHouseholdMembers } from '@/lib/households/queries';
import { getBudget } from '@/lib/budgets/queries';
import { deleteBudgetAction } from '@/lib/budgets/actions';
import { BudgetForm } from '@/components/budgets/budget-form';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function EditBudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [budget, categories, members] = await Promise.all([
    getBudget(id).catch(() => null),
    listCategoriesForCurrentHousehold(),
    listHouseholdMembers(),
  ]);
  if (!budget) notFound();

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-md">
      <h1 className="text-2xl font-semibold">Edit budget</h1>

      <BudgetForm
        categories={categories as never}
        members={members}
        initial={{
          id: budget.id,
          amount_cents: budget.amount_cents,
          period_unit: budget.period_unit as 'month' | 'year',
          category_id: budget.category_id,
          member_id: budget.member_id,
        }}
      />

      <form
        action={async () => {
          'use server';
          const { redirect } = await import('next/navigation');
          await deleteBudgetAction(id);
          redirect('/app/budgets');
        }}
      >
        <Button type="submit" variant="destructive">Delete budget</Button>
      </form>
    </main>
  );
}
```

- [ ] **Step 2: Build check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm build
```

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/app/app/budgets/
git commit -m "feat(budgets): edit page with delete

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 12: Add Budgets to sidebar navigation

**File to modify:** `web/src/components/app-sidebar.tsx`

- [ ] **Step 1: Read the file**

Look at the current "Money" section. It already has Dashboard, Transactions, Accounts entries.

- [ ] **Step 2: Add Budgets entry**

Add a new item between Transactions and Accounts (or after Accounts — pick what feels natural). Use the `Target` icon from `lucide-react`.

Example diff (adjust to match the file's existing pattern):

```tsx
import { LayoutDashboard, ArrowLeftRight, Wallet, Target, Settings2 } from 'lucide-react';

// inside the "Money" group's items:
{ title: 'Budgets', url: '/app/budgets', icon: Target },
```

- [ ] **Step 3: Build check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm build
```

- [ ] **Step 4: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/components/app-sidebar.tsx
git commit -m "feat(nav): add Budgets to sidebar

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 13: Dashboard budget-progress widget

**Files:**
- Create: `web/src/components/budgets/budget-progress-widget.tsx`
- Modify: `web/src/app/app/page.tsx`

- [ ] **Step 1: Write the widget component**

```tsx
// web/src/components/budgets/budget-progress-widget.tsx
import Link from 'next/link';
import { listBudgetsWithProgress } from '@/lib/budgets/queries';
import { BudgetCard } from './budget-card';

export async function BudgetProgressWidget() {
  const budgets = await listBudgetsWithProgress();
  if (budgets.length === 0) {
    return (
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium uppercase text-muted-foreground tracking-wide">Budgets</h2>
          <Link href="/app/budgets/new" className="text-sm underline">Create one</Link>
        </div>
        <p className="text-sm text-muted-foreground">No budgets set yet.</p>
      </section>
    );
  }

  const top = budgets
    .map((b) => ({ ...b, pct: b.amount_cents > 0 ? b.spent_cents / b.amount_cents : 0 }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase text-muted-foreground tracking-wide">Top budgets</h2>
        <Link href="/app/budgets" className="text-sm underline">See all</Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {top.map((b) => <BudgetCard key={b.id} b={b} />)}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Update the dashboard page** at `web/src/app/app/page.tsx`

Replace the existing dashboard content with:

```tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BudgetProgressWidget } from '@/components/budgets/budget-progress-widget';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  return (
    <main className="p-4 md:p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Link href="/app/transactions/new">
          <Button>Add transaction</Button>
        </Link>
      </header>

      <BudgetProgressWidget />
    </main>
  );
}
```

- [ ] **Step 3: Build check**

```bash
cd /Users/marwanbukhori/player1/web && pnpm build
```

- [ ] **Step 4: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(dashboard): top-3 budgets widget

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 14: E2E test for the budget flow

**File to create:** `web/tests/e2e/budgets.spec.ts`

- [ ] **Step 1: Write the spec**

```ts
import { test, expect } from '@playwright/test';

test('user can create a budget and see progress on dashboard', async ({ page }) => {
  const email = `e2e-budget-${Date.now()}@belanjawan.test`;
  const password = 'password123';

  // Sign up
  await page.goto('/auth/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/onboarding(\/|$)/);
  await page.getByRole('link', { name: /create a household/i }).click();
  await page.getByLabel(/household name/i).fill('Budget E2E');
  await page.getByRole('button', { name: /create household/i }).click();

  await expect(page).toHaveURL(/\/app(\/|$)/);

  // Create a budget
  await page.goto('/app/budgets');
  await page.getByRole('link', { name: /^add$/i }).click();
  await expect(page).toHaveURL(/\/app\/budgets\/new$/);

  await page.getByLabel(/amount/i).fill('500.00');
  // Period defaults to month; leave it.
  // Pick first expense category from the category select.
  const triggers = page.locator('[data-slot="select-trigger"]');
  await triggers.nth(1).click(); // Category trigger (index 1: amount? no — period, category, member)
  await page.locator('[data-slot="select-content"][data-open]').waitFor();
  // Skip the "Whole household" first item; pick the second
  const items = page.locator('[data-slot="select-content"][data-open] [data-slot="select-item"]');
  await items.nth(1).click();

  await page.getByRole('button', { name: /create budget/i }).click();

  await expect(page).toHaveURL(/\/app\/budgets$/);
  await expect(page.getByText('RM 0.00 / RM 500.00')).toBeVisible();

  // Dashboard widget shows the budget
  await page.goto('/app');
  await expect(page.getByText(/top budgets/i)).toBeVisible();
  await expect(page.getByText('RM 0.00 / RM 500.00')).toBeVisible();
});
```

(If selectors need adjustment, iterate. The base-ui Select uses `[data-slot="select-trigger"]` and `[data-slot="select-item"]` per earlier learnings.)

- [ ] **Step 2: Run**

```bash
cd /Users/marwanbukhori/player1/web && pnpm test:e2e
```

Expected: 2 specs total pass (existing sign-up-and-log-txn + new budgets).

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/tests/e2e/budgets.spec.ts
git commit -m "test(e2e): budget creation and dashboard widget

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Done — final state

After all 14 tasks:
- A new `budgets` table with RLS-enforced household isolation.
- A `/app/budgets` page listing all active budgets with progress bars.
- Create, edit, and delete a budget via dedicated pages.
- Top-3 budgets widget injected into the dashboard.
- Sidebar nav includes "Budgets".
- 6 new unit tests, 1 new integration test (RLS), 1 new E2E spec.

---

## Self-review

**Spec coverage:**
- "Per-category monthly budget" → Task 1 schema + Task 6 card + Task 9 list. ✓
- "Per-member personal budgets" → schema supports `member_id`; form has Member selector (Task 7). ✓
- "Household-wide spending cap" → schema supports both `category_id` and `member_id` nullable; UNSCOPED option in form. ✓
- "Dashboard budget progress widget" → Task 13. ✓
- "Budget vs actual in monthly report" → out of scope for v0.2 budgets plan; monthly report is its own future feature. Acceptable.
- "No rollover in v1" → not implemented. ✓ (matches spec).

**Placeholder scan:** No "TODO", "TBD", "add appropriate handling" patterns. Every step has runnable code or exact commands.

**Type consistency:** `BudgetInput`, `BudgetWithProgress`, `createBudgetAction`, `updateBudgetAction`, `deleteBudgetAction`, `listBudgetsWithProgress`, `getBudget`, `listHouseholdMembers` — used consistently across tasks. Column names match the migration: `household_id`, `category_id`, `member_id`, `amount_cents`, `period_unit`, `effective_from`, `effective_to`, `active`.

**Known UX gap:** the edit page (Task 11) uses an inline async `<form action={...}>` to invoke delete. This works in Next 15+; in older Next versions, server actions on form elements need a different pattern. We're on Next 16, so fine.
