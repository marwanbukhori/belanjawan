# Belanjawan v0.2 — Receipts + Tesseract OCR Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let users snap a photo of a receipt; Tesseract.js runs OCR in the browser; heuristics pre-fill merchant + total + date; the user confirms and saves as a transaction (or a standalone receipt for later triage).

**Architecture:** Client-side OCR (Tesseract.js, browser-only — no network for OCR). Image uploaded to Supabase Storage in a private `receipts` bucket. Receipts can be linked to one or more transactions, or stay orphan (Inbox view). The OCR pipeline is wrapped behind a clean `extractReceipt(image): Promise<ReceiptDraft>` interface so we can swap Tesseract → LLM vision in v1.2 without rewriting the UI.

**Tech Stack:** Same as v0.1 + `tesseract.js` (^6.x), Supabase Storage SDK (`@supabase/supabase-js` already installed).

**Out of scope:**
- LLM-vision OCR (v1.2).
- Image enhancement / auto-rotation / deskew (could improve OCR accuracy, but deferred).
- Receipt line-item extraction (we extract total only in v0.2).
- WebP/AVIF compression on upload (deferred; we'll upload originals).

**Reference:** Spec section "Receipts" and "Receipt → transaction flow".

---

## File structure

```
supabase/migrations/
  └── 0008_receipts.sql                        # receipts table + RLS + storage bucket + policies

web/src/
├── app/
│   └── app/
│       ├── receipts/
│       │   ├── page.tsx                       # Inbox: orphan receipts
│       │   ├── new/page.tsx                   # capture + OCR + confirm
│       │   └── [id]/page.tsx                  # view a receipt
│       └── transactions/
│           └── new/page.tsx                   # MODIFY — add "From receipt" affordance
├── lib/
│   └── receipts/
│       ├── queries.ts
│       ├── actions.ts
│       ├── schema.ts
│       ├── ocr.ts                             # extractReceipt() — Tesseract backend
│       └── parse.ts                           # parseReceiptText() — heuristics
└── components/
    ├── receipts/
    │   ├── receipt-capture.tsx                # file picker / camera trigger (client)
    │   ├── ocr-runner.tsx                     # runs Tesseract, shows progress (client)
    │   ├── receipt-confirm-form.tsx           # confirmation form (client)
    │   └── receipt-card.tsx
    └── app-sidebar.tsx                        # MODIFY — add "Receipts" link

web/tests/
├── unit/
│   ├── receipt-parse.test.ts                  # parser heuristics
│   └── receipts-schema.test.ts                # zod schema
└── integration/
    └── rls-receipts.test.ts
```

---

## Task 1: Receipts schema + storage bucket + RLS

**File:** `supabase/migrations/0008_receipts.sql`

- [ ] **Step 1: Write the migration**

```sql
-- supabase/migrations/0008_receipts.sql

create type public.receipt_ocr_status as enum ('pending', 'done', 'failed', 'skipped');

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  storage_path text not null,                  -- e.g. "<household_id>/<receipt_id>.jpg"
  mime_type text,
  ocr_status public.receipt_ocr_status not null default 'pending',
  ocr_raw_text text,
  ocr_parsed jsonb,                            -- { merchant, total_cents, date, confidence }
  ocr_confidence real,                         -- 0..1
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index on public.receipts (household_id, created_at desc);

-- Link a receipt to zero or more transactions (one receipt → many transactions when split)
alter table public.transactions
  add column receipt_id uuid references public.receipts(id) on delete set null;

create index on public.transactions (receipt_id) where receipt_id is not null;

-- RLS
alter table public.receipts enable row level security;

create policy "receipts: members readable"
  on public.receipts for select
  using (household_id in (select public.user_household_ids()));

create policy "receipts: adults writable"
  on public.receipts for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    ) and uploaded_by = auth.uid()
  );

create policy "receipts: adults updatable"
  on public.receipts for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "receipts: adults deletable"
  on public.receipts for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- Storage bucket: private 'receipts'
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

-- Storage policies: object path is "<household_id>/..."; allow members of that household
create policy "receipts-storage: members read"
  on storage.objects for select
  using (
    bucket_id = 'receipts'
    and (split_part(name, '/', 1))::uuid in (select public.user_household_ids())
  );

create policy "receipts-storage: adults write"
  on storage.objects for insert
  with check (
    bucket_id = 'receipts'
    and (split_part(name, '/', 1))::uuid in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "receipts-storage: adults delete"
  on storage.objects for delete
  using (
    bucket_id = 'receipts'
    and (split_part(name, '/', 1))::uuid in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );
```

- [ ] **Step 2: Apply**

```bash
cd /Users/marwanbukhori/player1 && supabase db reset
```

Expected: 8 migrations applied. `receipts` bucket created in Storage.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0008_receipts.sql
git commit -m "feat(db): receipts table + RLS + storage bucket + policies

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Integration test — receipts RLS

**File:** `web/tests/integration/rls-receipts.test.ts`

- [ ] **Step 1: Write**

```ts
import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — receipts', () => {
  it('user A cannot read user B’s receipts', async () => {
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
```

- [ ] **Step 2: Run** `pnpm test:integration` — expect 8 tests pass (7 + 1 new).

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/tests/integration/rls-receipts.test.ts
git commit -m "test(rls): receipts isolation between households

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Receipt parser heuristics + unit tests

**Files:** `web/src/lib/receipts/parse.ts`, `web/tests/unit/receipt-parse.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// web/tests/unit/receipt-parse.test.ts
import { describe, it, expect } from 'vitest';
import { parseReceiptText } from '@/lib/receipts/parse';

describe('parseReceiptText', () => {
  it('extracts total from a typical Mydin receipt', () => {
    const text = `
      MYDIN MART USJ
      Tarikh: 23/05/2026 14:32
      Item 1     12.30
      Item 2      5.50
      Item 3     69.60
      JUMLAH     87.40
      CASH      100.00
      CHANGE     12.60
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(8740);
    expect(r.date).toBeInstanceOf(Date);
    expect(r.date?.getUTCFullYear()).toBe(2026);
    expect(r.merchant).toMatch(/MYDIN/);
  });

  it('extracts total when label is "TOTAL"', () => {
    const text = `
      Starbucks KLCC
      2026-05-23
      Latte     18.00
      TOTAL     18.00
      Thanks!
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(1800);
  });

  it('extracts total with "RM" prefix', () => {
    const text = `
      Quick Mart
      04 May 2026
      Bread RM 4.50
      Milk RM 7.20
      Total: RM 11.70
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(1170);
  });

  it('falls back to largest number if no TOTAL/JUMLAH label', () => {
    const text = `
      Some merchant
      05/05/2026
      Item one     3.50
      Item two     2.00
      Item three  10.00
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(1000);
  });

  it('returns nulls when input is unreadable', () => {
    const r = parseReceiptText('!@#$%');
    expect(r.total_cents).toBeNull();
    expect(r.date).toBeNull();
  });

  it('parses YYYY-MM-DD date format', () => {
    const r = parseReceiptText('Foo\n2026-12-31\nTotal 5.00');
    expect(r.date?.toISOString().slice(0, 10)).toBe('2026-12-31');
  });

  it('parses DD/MM/YYYY date format', () => {
    const r = parseReceiptText('Foo\n31/12/2026\nTotal 5.00');
    expect(r.date?.toISOString().slice(0, 10)).toBe('2026-12-31');
  });
});
```

- [ ] **Step 2: Implement `web/src/lib/receipts/parse.ts`**

```ts
import { parseMyrToCents } from '@/lib/money';

export type ReceiptDraft = {
  merchant: string | null;
  total_cents: number | null;
  date: Date | null;
  confidence: number;       // 0..1
  raw_text: string;
};

const totalLabelPatterns = [
  /\b(?:jumlah|grand\s*total|total|amount\s+due|amaun)\b[^\n]*?(?:rm\s*)?(\d{1,3}(?:,\d{3})*(?:\.\d{2})|\d+\.\d{2})/i,
];

const allAmountPattern = /(?:rm\s*)?(\d{1,3}(?:,\d{3})*\.\d{2})/gi;

function extractTotal(text: string): number | null {
  for (const re of totalLabelPatterns) {
    const m = text.match(re);
    if (m && m[1]) {
      try {
        return parseMyrToCents(m[1]);
      } catch {
        // continue
      }
    }
  }
  // Fallback: largest decimal amount in the text
  const matches = Array.from(text.matchAll(allAmountPattern));
  const cents = matches
    .map((m) => {
      try { return parseMyrToCents(m[1]); } catch { return 0; }
    })
    .filter((c) => c > 0);
  if (cents.length === 0) return null;
  return Math.max(...cents);
}

function extractDate(text: string): Date | null {
  // ISO: 2026-05-23
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    const d = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
    if (!isNaN(d.getTime())) return d;
  }
  // DD/MM/YYYY  (Malaysian convention)
  const dmy = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (dmy) {
    const d = new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])));
    if (!isNaN(d.getTime())) return d;
  }
  // "23 May 2026" / "04 May 2026"
  const written = text.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})\b/i);
  if (written) {
    const months: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    };
    const monthIndex = months[written[2].toLowerCase().slice(0, 3)];
    const d = new Date(Date.UTC(Number(written[3]), monthIndex, Number(written[1])));
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

function extractMerchant(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  // First non-empty line is usually the merchant
  return lines[0].slice(0, 80);
}

export function parseReceiptText(rawText: string): ReceiptDraft {
  const text = rawText.normalize('NFKC');
  const total_cents = extractTotal(text);
  const date = extractDate(text);
  const merchant = extractMerchant(text);
  // Crude confidence: 1.0 if all three present, 0.66 if two, 0.33 if one, 0 if none.
  const presentCount = (total_cents != null ? 1 : 0) + (date != null ? 1 : 0) + (merchant != null ? 1 : 0);
  const confidence = presentCount / 3;
  return { merchant, total_cents, date, confidence, raw_text: rawText };
}
```

- [ ] **Step 3: Run** `pnpm test` — expect green (29 + 7 new = 36).

- [ ] **Step 4: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(receipts): heuristic parser + unit tests

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Receipts Zod schema

**Files:** `web/src/lib/receipts/schema.ts`, `web/tests/unit/receipts-schema.test.ts`

- [ ] **Step 1: Write test**

```ts
import { describe, it, expect } from 'vitest';
import { receiptConfirmSchema } from '@/lib/receipts/schema';

const uuid = '550e8400-e29b-41d4-a716-446655440000';

describe('receiptConfirmSchema', () => {
  it('accepts a full confirmation', () => {
    const r = receiptConfirmSchema.safeParse({
      receipt_id: uuid,
      merchant: 'Mydin',
      amount: '87.40',
      occurred_at: '2026-05-23',
      account_id: uuid,
      category_id: uuid,
    });
    expect(r.success).toBe(true);
  });

  it('rejects empty merchant', () => {
    const r = receiptConfirmSchema.safeParse({
      receipt_id: uuid,
      merchant: '',
      amount: '87.40',
      occurred_at: '2026-05-23',
      account_id: uuid,
      category_id: uuid,
    });
    expect(r.success).toBe(false);
  });
});
```

- [ ] **Step 2: Implement**

```ts
// web/src/lib/receipts/schema.ts
import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = z.string().regex(uuidRegex, 'Invalid UUID');

export const receiptConfirmSchema = z.object({
  receipt_id: uuid,
  merchant: z.string().min(1).max(120),
  amount: z.string().refine((v) => {
    try { return parseMyrToCents(v) > 0; } catch { return false; }
  }, 'Amount must be a positive number'),
  occurred_at: z.coerce.date(),
  account_id: uuid,
  category_id: uuid,
  notes: z.string().max(2000).optional().default(''),
});

export type ReceiptConfirm = z.infer<typeof receiptConfirmSchema>;
```

- [ ] **Step 3: Run** `pnpm test` — green.

- [ ] **Step 4: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(receipts): zod confirmation schema + tests

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Install Tesseract.js + OCR wrapper

**File:** `web/src/lib/receipts/ocr.ts`

- [ ] **Step 1: Install**

```bash
cd /Users/marwanbukhori/player1/web && pnpm add tesseract.js
```

- [ ] **Step 2: Write `web/src/lib/receipts/ocr.ts`** — a clean interface around Tesseract so we can swap to LLM vision later

```ts
import { parseReceiptText, type ReceiptDraft } from './parse';

export type OcrProgress = { status: string; progress: number /* 0..1 */ };

/**
 * Run OCR on an image File/Blob in the browser and return a structured draft.
 * Loads Tesseract.js dynamically (it's a heavy dep — only fetched when called).
 */
export async function extractReceipt(
  image: File | Blob,
  onProgress?: (p: OcrProgress) => void,
): Promise<ReceiptDraft> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', undefined, {
    logger: (m: { status: string; progress: number }) => {
      if (onProgress) onProgress({ status: m.status, progress: m.progress });
    },
  });

  try {
    const { data } = await worker.recognize(image);
    const draft = parseReceiptText(data.text);
    // Blend Tesseract's per-page confidence with our heuristic confidence
    const ocrConfidence = (data.confidence ?? 0) / 100;
    return { ...draft, confidence: (draft.confidence + ocrConfidence) / 2 };
  } finally {
    await worker.terminate();
  }
}
```

- [ ] **Step 3: Compile check** `pnpm tsc --noEmit`.

- [ ] **Step 4: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(receipts): Tesseract.js OCR wrapper with progress

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: Receipt queries

**File:** `web/src/lib/receipts/queries.ts`

- [ ] **Step 1: Write**

```ts
import { createClient } from '@/lib/supabase/server';

export type ReceiptRow = {
  id: string;
  storage_path: string;
  mime_type: string | null;
  ocr_status: 'pending' | 'done' | 'failed' | 'skipped';
  ocr_confidence: number | null;
  confirmed_at: string | null;
  created_at: string;
  signed_url?: string;
};

export async function listOrphanReceipts(): Promise<ReceiptRow[]> {
  const supabase = await createClient();
  // Orphan = not yet linked to any transaction
  const { data: receipts } = await supabase
    .from('receipts')
    .select('id, storage_path, mime_type, ocr_status, ocr_confidence, confirmed_at, created_at')
    .order('created_at', { ascending: false });
  if (!receipts) return [];

  // Filter out receipts referenced by any transaction
  const ids = receipts.map((r) => r.id);
  const { data: linked } = await supabase
    .from('transactions')
    .select('receipt_id')
    .in('receipt_id', ids);
  const linkedIds = new Set((linked ?? []).map((t) => t.receipt_id));

  return receipts.filter((r) => !linkedIds.has(r.id)) as ReceiptRow[];
}

export async function getReceipt(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('receipts')
    .select('id, household_id, uploaded_by, storage_path, mime_type, ocr_status, ocr_raw_text, ocr_parsed, ocr_confidence, confirmed_at, created_at')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function getReceiptSignedUrl(storagePath: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from('receipts')
    .createSignedUrl(storagePath, 3600); // 1h
  return data?.signedUrl ?? null;
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/lib/receipts/queries.ts
git commit -m "feat(receipts): list + get queries + signed URL helper

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: Receipt server actions

**File:** `web/src/lib/receipts/actions.ts`

- [ ] **Step 1: Write**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { receiptConfirmSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';
import { getCurrentHousehold } from '@/lib/households/queries';

/**
 * Upload an image to storage and create a receipts row in 'pending' status.
 * Returns the new receipt id and signed URL the client can use.
 */
export async function uploadReceiptAction(formData: FormData) {
  const file = formData.get('file');
  if (!(file instanceof File)) return { error: 'No file provided.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  const household = await getCurrentHousehold();
  if (!household) return { error: 'No active household.' };

  // 1. Insert pending receipt row to mint an id
  const { data: receipt, error: insertErr } = await supabase
    .from('receipts')
    .insert({
      household_id: household.id,
      uploaded_by: user.id,
      storage_path: '__pending__',
      mime_type: file.type,
      ocr_status: 'pending',
    })
    .select('id')
    .single();
  if (insertErr || !receipt) return { error: insertErr?.message ?? 'Insert failed.' };

  // 2. Upload to storage at <household_id>/<receipt_id>.<ext>
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${household.id}/${receipt.id}.${ext}`;
  const buffer = await file.arrayBuffer();

  const { error: uploadErr } = await supabase.storage
    .from('receipts')
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (uploadErr) {
    // Best-effort cleanup
    await supabase.from('receipts').delete().eq('id', receipt.id);
    return { error: uploadErr.message };
  }

  // 3. Update receipts row with final path
  await supabase
    .from('receipts')
    .update({ storage_path: path })
    .eq('id', receipt.id);

  return { receipt_id: receipt.id, storage_path: path };
}

/**
 * Confirm a receipt by recording the OCR result and (optionally) creating a transaction.
 */
export async function confirmReceiptAction(formData: FormData) {
  const parsed = receiptConfirmSchema.safeParse({
    receipt_id: String(formData.get('receipt_id') ?? ''),
    merchant: String(formData.get('merchant') ?? ''),
    amount: String(formData.get('amount') ?? ''),
    occurred_at: String(formData.get('occurred_at') ?? new Date().toISOString()),
    account_id: String(formData.get('account_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // Resolve household via the account
  const { data: account } = await supabase
    .from('accounts')
    .select('household_id')
    .eq('id', parsed.data.account_id)
    .single();
  if (!account) return { error: 'Account not found.' };

  // 1. Update receipt: mark done + confirmed, store parsed merchant
  const { error: updateErr } = await supabase
    .from('receipts')
    .update({
      ocr_status: 'done',
      ocr_parsed: { merchant: parsed.data.merchant, total_cents: parseMyrToCents(parsed.data.amount), date: parsed.data.occurred_at.toISOString() },
      confirmed_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.receipt_id);
  if (updateErr) return { error: updateErr.message };

  // 2. Create the linked transaction
  const { error: txnErr } = await supabase.from('transactions').insert({
    household_id: account.household_id,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    member_id: user.id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    direction: 'debit',
    occurred_at: parsed.data.occurred_at.toISOString(),
    description: parsed.data.merchant,
    notes: parsed.data.notes || null,
    receipt_id: parsed.data.receipt_id,
  });
  if (txnErr) return { error: txnErr.message };

  revalidatePath('/app/receipts');
  revalidatePath('/app/transactions');
  revalidatePath('/app');
  redirect('/app/transactions');
}

export async function deleteReceiptAction(id: string) {
  const supabase = await createClient();
  // Find storage path first
  const { data: receipt } = await supabase
    .from('receipts')
    .select('storage_path')
    .eq('id', id)
    .single();

  if (receipt?.storage_path && receipt.storage_path !== '__pending__') {
    await supabase.storage.from('receipts').remove([receipt.storage_path]);
  }
  await supabase.from('receipts').delete().eq('id', id);
  revalidatePath('/app/receipts');
}
```

- [ ] **Step 2: Compile check.**

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/lib/receipts/actions.ts
git commit -m "feat(receipts): upload / confirm / delete server actions

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Receipt capture + OCR runner client components

**Files:**
- `web/src/components/receipts/receipt-capture.tsx`
- `web/src/components/receipts/ocr-runner.tsx`

- [ ] **Step 1: Write `receipt-capture.tsx`** (file input with camera affordance)

```tsx
'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, Upload } from 'lucide-react';

export function ReceiptCapture({ onFile }: { onFile: (file: File) => void }) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    onFile(file);
  }

  return (
    <div className="space-y-3">
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleChange}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleChange}
      />

      {preview ? (
        <div className="border rounded-md overflow-hidden bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Receipt preview" className="w-full max-h-[60vh] object-contain" />
        </div>
      ) : (
        <div className="border-2 border-dashed rounded-md p-8 text-center text-muted-foreground">
          <p>Capture or upload a photo of the receipt.</p>
        </div>
      )}

      <div className="flex gap-2">
        <Button type="button" onClick={() => cameraRef.current?.click()} className="flex-1">
          <Camera className="size-4 mr-2" /> Camera
        </Button>
        <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} className="flex-1">
          <Upload className="size-4 mr-2" /> Upload
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Write `ocr-runner.tsx`**

```tsx
'use client';

import { useEffect, useState } from 'react';
import { extractReceipt, type OcrProgress } from '@/lib/receipts/ocr';
import type { ReceiptDraft } from '@/lib/receipts/parse';
import { Progress } from '@/components/ui/progress';

export function OcrRunner({
  file,
  onDone,
}: {
  file: File;
  onDone: (draft: ReceiptDraft) => void;
}) {
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    extractReceipt(file, (p) => {
      if (!cancelled) setProgress(p);
    })
      .then((draft) => {
        if (cancelled) return;
        onDone(draft);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e?.message ?? 'OCR failed');
      });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  if (error) return <p className="text-sm text-destructive">OCR failed: {error}</p>;

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground capitalize">{progress?.status ?? 'Preparing…'}</p>
      <Progress value={(progress?.progress ?? 0) * 100} />
    </div>
  );
}
```

If `web/src/components/ui/progress.tsx` doesn't exist, install it: `pnpm dlx shadcn@latest add progress`.

- [ ] **Step 3: Install progress if missing**

```bash
cd /Users/marwanbukhori/player1/web && pnpm dlx shadcn@latest add progress
```

If already installed, this is a no-op.

- [ ] **Step 4: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(receipts): capture + OCR runner client components

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 9: Receipt confirm form

**File:** `web/src/components/receipts/receipt-confirm-form.tsx`

- [ ] **Step 1: Write**

```tsx
'use client';

import { useState, useTransition } from 'react';
import { confirmReceiptAction } from '@/lib/receipts/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { ReceiptDraft } from '@/lib/receipts/parse';

type Account = { id: string; name: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

export function ReceiptConfirmForm({
  receiptId,
  draft,
  accounts,
  categories,
}: {
  receiptId: string;
  draft: ReceiptDraft;
  accounts: Account[];
  categories: Category[];
}) {
  const [pending, startTransition] = useTransition();
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState<string>('');

  const expenseCategories = categories.filter((c) => c.kind === 'expense');

  const dateDefault = draft.date
    ? draft.date.toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const amountDefault = draft.total_cents != null ? (draft.total_cents / 100).toFixed(2) : '';

  const lowConfidence = draft.confidence < 0.6;

  return (
    <form
      action={(formData) => {
        formData.set('receipt_id', receiptId);
        formData.set('account_id', accountId);
        formData.set('category_id', categoryId);
        const raw = String(formData.get('occurred_at') ?? '');
        if (raw && raw.length === 10) formData.set('occurred_at', `${raw}T00:00:00.000Z`);
        startTransition(async () => {
          const result = await confirmReceiptAction(formData);
          if (result?.error) toast.error(result.error);
        });
      }}
      className="space-y-4 max-w-md"
    >
      {lowConfidence && (
        <div className="text-xs text-amber-400 border border-amber-500/40 bg-amber-500/5 rounded-md p-2">
          OCR confidence is low ({Math.round(draft.confidence * 100)}%). Double-check the fields below.
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="merchant">Merchant</Label>
        <Input id="merchant" name="merchant" defaultValue={draft.merchant ?? ''} required />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount (MYR)</Label>
          <Input id="amount" name="amount" inputMode="decimal" required defaultValue={amountDefault} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="occurred_at">Date</Label>
          <Input id="occurred_at" name="occurred_at" type="date" required defaultValue={dateDefault} />
        </div>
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
            {expenseCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon ? `${c.icon}  ` : ''}{c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={pending || !accountId || !categoryId} className="w-full">
        {pending ? 'Saving…' : 'Save as transaction'}
      </Button>
    </form>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/components/receipts/receipt-confirm-form.tsx
git commit -m "feat(receipts): confirmation form with low-confidence warning

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 10: New receipt capture page (the main flow)

**File:** `web/src/app/app/receipts/new/page.tsx`

This page orchestrates capture → upload → OCR → confirm. It's a client component because it needs state across steps.

- [ ] **Step 1: Write a server wrapper + client orchestrator**

`web/src/app/app/receipts/new/page.tsx` (server component fetching dropdown options):

```tsx
import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { NewReceiptFlow } from '@/components/receipts/new-receipt-flow';

export const dynamic = 'force-dynamic';

export default async function NewReceiptPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);

  return (
    <main className="p-4 md:p-6 space-y-4 max-w-2xl">
      <h1 className="text-2xl font-semibold">Snap a receipt</h1>
      <NewReceiptFlow accounts={accounts as never} categories={categories as never} />
    </main>
  );
}
```

`web/src/components/receipts/new-receipt-flow.tsx` (the orchestrator):

```tsx
'use client';

import { useState } from 'react';
import { ReceiptCapture } from './receipt-capture';
import { OcrRunner } from './ocr-runner';
import { ReceiptConfirmForm } from './receipt-confirm-form';
import { uploadReceiptAction } from '@/lib/receipts/actions';
import type { ReceiptDraft } from '@/lib/receipts/parse';
import { toast } from 'sonner';

type Account = { id: string; name: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

type Stage =
  | { kind: 'capture' }
  | { kind: 'uploading'; file: File }
  | { kind: 'ocr'; file: File; receiptId: string }
  | { kind: 'confirm'; receiptId: string; draft: ReceiptDraft };

export function NewReceiptFlow({ accounts, categories }: { accounts: Account[]; categories: Category[] }) {
  const [stage, setStage] = useState<Stage>({ kind: 'capture' });

  async function handleFile(file: File) {
    setStage({ kind: 'uploading', file });

    // Send the file to the server action
    const formData = new FormData();
    formData.append('file', file);
    const result = await uploadReceiptAction(formData);

    if ('error' in result) {
      toast.error(result.error);
      setStage({ kind: 'capture' });
      return;
    }

    setStage({ kind: 'ocr', file, receiptId: result.receipt_id });
  }

  return (
    <div className="space-y-4">
      {stage.kind === 'capture' && <ReceiptCapture onFile={handleFile} />}

      {stage.kind === 'uploading' && (
        <p className="text-sm text-muted-foreground">Uploading…</p>
      )}

      {stage.kind === 'ocr' && (
        <OcrRunner
          file={stage.file}
          onDone={(draft) => setStage({ kind: 'confirm', receiptId: stage.receiptId, draft })}
        />
      )}

      {stage.kind === 'confirm' && (
        <ReceiptConfirmForm
          receiptId={stage.receiptId}
          draft={stage.draft}
          accounts={accounts}
          categories={categories}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Build check.**

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(receipts): new-receipt flow page (capture → OCR → confirm)

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 11: Receipts inbox (orphan list)

**Files:**
- `web/src/components/receipts/receipt-card.tsx`
- `web/src/app/app/receipts/page.tsx`

- [ ] **Step 1: Write `receipt-card.tsx`**

```tsx
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ReceiptRow } from '@/lib/receipts/queries';

export function ReceiptCard({ r }: { r: ReceiptRow }) {
  return (
    <Link href={`/app/receipts/${r.id}`} className="block">
      <Card className="hover:bg-accent/40 transition-colors">
        <CardContent className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium truncate">Receipt {r.id.slice(0, 8)}</p>
            <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString('en-MY')}</p>
          </div>
          <Badge variant={r.confirmed_at ? 'default' : 'secondary'}>
            {r.confirmed_at ? 'Confirmed' : 'Orphan'}
          </Badge>
        </CardContent>
      </Card>
    </Link>
  );
}
```

- [ ] **Step 2: Write `web/src/app/app/receipts/page.tsx`**

```tsx
import Link from 'next/link';
import { listOrphanReceipts } from '@/lib/receipts/queries';
import { ReceiptCard } from '@/components/receipts/receipt-card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function ReceiptsPage() {
  const receipts = await listOrphanReceipts();
  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <Button asChild>
          <Link href="/app/receipts/new">Snap</Link>
        </Button>
      </div>

      {receipts.length === 0 ? (
        <div className="text-center text-muted-foreground py-12 border border-dashed rounded-md">
          <p>No orphan receipts.</p>
          <p className="text-sm mt-1">Receipts you save without a transaction land here.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {receipts.map((r) => <ReceiptCard key={r.id} r={r} />)}
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(receipts): inbox page for orphan receipts

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 12: View receipt detail page

**File:** `web/src/app/app/receipts/[id]/page.tsx`

- [ ] **Step 1: Write**

```tsx
import { notFound, redirect } from 'next/navigation';
import { getReceipt, getReceiptSignedUrl } from '@/lib/receipts/queries';
import { deleteReceiptAction } from '@/lib/receipts/actions';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receipt = await getReceipt(id).catch(() => null);
  if (!receipt) notFound();
  const signedUrl = await getReceiptSignedUrl(receipt.storage_path);

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-xl">
      <h1 className="text-2xl font-semibold">Receipt</h1>

      {signedUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={signedUrl} alt="Receipt" className="w-full max-h-[70vh] object-contain rounded-md border" />
      ) : (
        <p className="text-sm text-muted-foreground">Image unavailable.</p>
      )}

      <div className="text-sm text-muted-foreground space-y-1">
        <p>Uploaded {new Date(receipt.created_at).toLocaleString('en-MY')}</p>
        <p>OCR: {receipt.ocr_status} {receipt.ocr_confidence != null && `(${Math.round(receipt.ocr_confidence * 100)}%)`}</p>
        <p>{receipt.confirmed_at ? `Confirmed ${new Date(receipt.confirmed_at).toLocaleString('en-MY')}` : 'Not yet confirmed'}</p>
      </div>

      <form
        action={async () => {
          'use server';
          await deleteReceiptAction(id);
          redirect('/app/receipts');
        }}
      >
        <Button type="submit" variant="destructive">Delete receipt</Button>
      </form>
    </main>
  );
}
```

- [ ] **Step 2: Build check.**

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/
git commit -m "feat(receipts): detail page with signed URL preview

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 13: Add Receipts to sidebar nav

**File:** `web/src/components/app-sidebar.tsx`

- [ ] **Step 1: Add "Receipts" entry**

In the "Money" group, add an item linking to `/app/receipts`. Use the `Receipt` icon from lucide-react.

```tsx
import { ..., Receipt } from 'lucide-react';
// inside Money items list:
// { title: 'Receipts', url: '/app/receipts', icon: Receipt },
```

- [ ] **Step 2: Build check** `pnpm build`.

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/components/app-sidebar.tsx
git commit -m "feat(nav): add Receipts to sidebar

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 14: Quick-add affordance on dashboard

**File:** `web/src/app/app/page.tsx`

- [ ] **Step 1: Add a "Snap receipt" link next to the existing "Add transaction" CTA in the header**

Wrap both CTAs in a horizontal flex. Use the `Camera` icon from lucide-react on the Snap button.

```tsx
import { Camera } from 'lucide-react';
// In the header section, where Add transaction button lives:
<div className="flex items-center gap-2">
  <Button asChild variant="outline">
    <Link href="/app/receipts/new"><Camera className="size-4 mr-2" /> Snap</Link>
  </Button>
  <Button asChild>
    <Link href="/app/transactions/new">Add transaction</Link>
  </Button>
</div>
```

- [ ] **Step 2: Build check.**

- [ ] **Step 3: Commit**

```bash
cd /Users/marwanbukhori/player1
git add web/src/app/app/page.tsx
git commit -m "feat(dashboard): snap receipt CTA in header

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Done — final state

After all 14 tasks:
- `receipts` table with RLS + private Storage bucket with object-level RLS.
- New flow at `/app/receipts/new`: capture → upload → OCR (Tesseract.js, in-browser) → confirm → linked transaction created.
- Inbox at `/app/receipts` lists orphans.
- Receipt detail page at `/app/receipts/[id]` with signed-URL image preview.
- Sidebar nav includes Receipts.
- Dashboard header has a "Snap" CTA.
- 8+ new unit tests (parser heuristics + zod schema), 1 new integration test, **no new E2E** in this plan (Tesseract OCR in a headless test is flaky; defer E2E for receipts to a follow-up).

## Self-review

**Spec coverage:**
- Receipt capture via camera + file upload — Task 8. ✓
- Tesseract.js client-side OCR — Tasks 5, 8. ✓
- Heuristic parser for merchant/total/date — Task 3. ✓
- Low-confidence warning in the confirm UI — Task 9. ✓
- Storage bucket private + RLS — Task 1. ✓
- One-receipt-many-transactions schema — Task 1 (`transactions.receipt_id` FK). ✓ (UI only creates one txn in v0.2.)
- Orphan inbox — Tasks 6, 11. ✓
- LLM-vision deferred to v1.2 — wrapper interface in Task 5 isolates the OCR backend. ✓

**Placeholders:** none.

**Type consistency:** `ReceiptDraft`, `ReceiptConfirm`, `ReceiptRow`, `uploadReceiptAction`, `confirmReceiptAction`, `deleteReceiptAction`, `listOrphanReceipts`, `getReceipt`, `getReceiptSignedUrl`, `extractReceipt` — used consistently.

**Mobile responsive:**
- Capture page uses `max-w-2xl` outer container, full-width camera/upload buttons.
- Confirm form uses `max-w-md`, with the amount/date row as `grid-cols-2` (acceptable at 375px).
- Inbox grid is 1 column on mobile, 2 on md+.

**Known gaps:**
- No image compression on upload — receipts may be larger than necessary. Mitigation: free-tier storage cap (1 GB) supports thousands of phone-sized receipts; revisit when we hit it.
- No retry button if OCR fails mid-flight — user has to start over. Acceptable for v0.2.
- Orphan inbox doesn't allow promoting an orphan to a transaction yet — defer to v0.2.1.
