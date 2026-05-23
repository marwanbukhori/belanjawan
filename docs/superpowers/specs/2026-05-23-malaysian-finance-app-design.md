# Malaysian Personal Finance App — Design Spec

**Status:** Approved during brainstorming, ready for implementation planning
**Date:** 2026-05-23
**Working title:** TBD (pick before public launch)

## 1. Product summary

A web-based personal finance app for Malaysian households. Users track every expense and income, store receipts, and the app automatically produces the two reports Malaysians actually need: an **LHDN tax-relief tracker** for income tax season and a **zakat calculator** for those who opt in. Mobile-first PWA with dedicated desktop layouts. Free tier targets adoption; Pro tier (RM 9.99/month) targets serious users and tax-season converts.

Built entirely on free-tier infrastructure (Supabase + Netlify + Chip) for as long as possible.

## 2. Goals and non-goals

### Goals (v1)
- Capture every transaction (manual or via receipt photo) in under 10 seconds.
- Run as a household: multiple members, joint and personal transactions, per-member tax filing.
- Automatically map transactions to LHDN reliefs (~15 individual reliefs) and zakat treatments.
- Provide monthly and annual reports with budget-vs-actual and relief-cap progress.
- Subscriptions via Chip with FPX, e-wallet, and card support.
- Mobile-first PWA, desktop-optimized layouts for reports and admin.

### Non-goals (explicitly out of v1)
- Bank-account auto-sync / Open Banking.
- Investment, share, EPF tracking beyond what zakat needs.
- Multi-currency / FX conversion.
- Web-clipper or email-forwarding for receipts.
- Native iOS/Android apps.
- AI-categorisation (deferred until LLM-vision swap).
- Goals / sinking funds.
- Bill-splitting beyond display.
- Crypto.
- Direct LHDN e-Filing or zakat payment integration.
- Tax "what if" simulator.

### Roadmap (post-v1)
- v1.1: Email reminders, CSV exports for relief categories, receipt text-search.
- v1.2: LLM-vision OCR (Claude Haiku or GPT-4o-mini) gated to Pro.
- v2: Business tier (freelancer / sole-proprietor / e-hailing) with Form B helper.

## 3. Audience

**Primary:** Malaysian households (couples, families) where at least one member files individual income tax. Zakat-paying Muslims are a first-class user segment but the app is usable by non-Muslims (zakat features opt-in per household).

**Initial user (alpha):** the app author. Single household, used daily, dogfood as the only quality bar that matters.

## 4. Architecture

```
┌───────────────────────────────────────────────────────────────┐
│  Client (phone primary, desktop secondary)                    │
│  - PWA, installable                                           │
│  - Camera → Tesseract.js (client-side OCR, no network)        │
└───────────────────────────────────────────────────────────────┘
                              │
┌───────────────────────────────────────────────────────────────┐
│  Frontend — Netlify (free tier)                               │
│  - Next.js 15+ App Router, React Server Components             │
│  - shadcn/ui, Tailwind, TypeScript                            │
│  - Public routes (marketing, pricing, auth)                   │
│  - App routes (dashboard, transactions, reports, zakat)       │
│  - API routes (Chip webhooks, server actions)                 │
└───────────────────────────────────────────────────────────────┘
                              │
┌───────────────────────────────────────────────────────────────┐
│  Backend — Supabase (free tier)                               │
│  - Postgres with Row-Level Security (RLS) on every table      │
│  - Auth (email + magic link, Google OAuth later)              │
│  - Storage (private bucket for receipt images)                │
│  - Edge Functions (for jobs that call external services)      │
│  - pg_cron (recurring txns, monthly rollups, sweeps)          │
└───────────────────────────────────────────────────────────────┘
                              │
┌───────────────────────────────────────────────────────────────┐
│  External                                                     │
│  - Chip (chip-in.asia): FPX, e-wallets, card, subscriptions   │
│  - Resend or Postmark: transactional email (free tier)        │
└───────────────────────────────────────────────────────────────┘
```

**Key architectural decisions:**
- **No Railway in v1.** All scheduled work is `pg_cron` + Supabase Edge Functions. Re-introduce Railway only if a long-running container is needed.
- **OCR is client-side via Tesseract.js.** Image never leaves the device for OCR; only the original (if user opts to save it) is uploaded to Storage afterwards.
- **OCR is abstracted behind an interface** so the Tesseract → LLM-vision swap is a config change, not a rewrite.
- **RLS is the keystone** of multi-tenancy. Every domain table has `household_id`; policies enforce membership.
- **Money is `bigint` cents**, never `numeric` or `float`.
- **Reports are materialised** into `monthly_snapshots` (jsonb payload) on the 1st of each month — instant reads, no full-table recompute.

## 5. Data model

### Identity & household
- **`profiles`** — extends `auth.users`. `display_name`, `default_household_id`, `locale` (`en-MY` / `ms-MY`), `state` (for zakat defaults).
- **`households`** — `name`, `base_currency` (always `MYR` v1), `created_by`.
- **`household_members`** — `(household_id, user_id, role)`. Role: `owner | adult | viewer`. Also `is_taxpayer` (bool) and `display_name_in_household`.
- **`household_invites`** — `household_id`, `token`, `role`, `expires_at`, `used_at`. 7-day expiry, single-use.

### Money
- **`accounts`** — `household_id`, `name`, `kind` (`bank | ewallet | cash | card`), `current_balance_cents` (denormalised via trigger).
- **`categories`** — `household_id` (nullable for global defaults), `name`, `kind` (`expense | income | transfer`), `tax_relief_code` (nullable, FK to `tax_relief_codes.code`), `zakat_treatment` (`income | savings | exempt | none`), `icon`, `color`.
- **`transactions`** — `household_id`, `account_id`, `category_id`, `member_id` (owner-for-tax), `amount_cents` (bigint), `direction` (`debit | credit`), `occurred_at`, `description`, `notes`, `receipt_id` (nullable), `recurring_rule_id` (nullable), `is_business` (default false; freelancer feature).
- **`transfers`** — `household_id`, `from_txn_id`, `to_txn_id`. Pairs two transactions so reports don't double-count.
- **`budgets`** — `household_id`, `category_id` (nullable: null = household total), `member_id` (nullable: null = whole household), `period_unit` (`month | year`), `amount_cents`, `effective_from`, `effective_to` (nullable), `active`.

### Receipts
- **`receipts`** — `household_id`, `storage_path`, `uploaded_by`, `ocr_status` (`pending | done | failed | skipped`), `ocr_raw_text`, `ocr_parsed` (jsonb: `merchant`, `total_cents`, `date`, `items[]`), `ocr_confidence` (float, 0–1), `confirmed_at`. One receipt → many transactions (allows splitting a single receipt across categories).

### Recurring
- **`recurring_rules`** — `household_id`, template fields mirroring `transactions`, plus `cadence` (`daily | weekly | monthly | yearly`), `interval` (int, e.g., every 2 weeks), `next_run_at`, `end_at` (nullable), `active`. Daily pg_cron materialises rows where `next_run_at <= now()`.

### Tax & zakat reference
- **`tax_relief_codes`** — enum-like reference table: `code`, `display_name_en`, `display_name_ms`, `description`. ~15 rows for individual reliefs; expand for business reliefs in v2.
- **`tax_relief_caps`** — `year`, `relief_code`, `cap_myr_cents`. Versioned by tax year because LHDN updates annually.
- **`zakat_nisab`** — `year`, `state`, `nisab_myr_cents`, `fitrah_myr_per_person_cents`.
- **`zakat_settings`** — `household_id`, `state`, `mazhab` (nullable), `opt_in`, `haul_start_date`.

### Subscriptions & limits
- **`subscriptions`** — `household_id`, `chip_customer_id`, `chip_subscription_id`, `plan` (`free | pro | business`), `status` (`active | past_due | cancelled | trialing`), `current_period_end`, `cancel_at_period_end`.
- **`usage_counters`** — `household_id`, `metric` (`receipts_ocr_this_month`), `period_start`, `count`. Reset by pg_cron monthly.
- **`webhook_events`** — `event_id` (unique), `provider` (`chip`), `payload`, `received_at`, `processed_at`. Idempotency for Chip retries.

### Reports
- **`monthly_snapshots`** — `household_id`, `month` (date, first-of-month), `payload` (jsonb: in/out totals, by-category, by-member, by-account, budget-vs-actual, relief totals, zakat-eligible income). Materialised by pg_cron on the 1st.

### Audit
- **`audit_log`** — append-only. Member additions, plan changes, deletions, sensitive field updates.

## 6. Authentication and permissions

### Sign-up
1. Supabase Auth: email + magic link in v1; Google OAuth before public launch.
2. Trigger creates `profile` row on `auth.users` insert.
3. First sign-in: prompt to **Create household** (user becomes `owner`) or **Join household** (invite token).

### Roles
- **`owner`** — manages billing, members, household settings. Full read/write.
- **`adult`** — full read/write on transactions/receipts/budgets. No billing or member management.
- **`viewer`** — read-only. Use case: accountant, parent of a teen.

`is_taxpayer` (bool, separate from role): controls whether the member appears in tax-relief tracking. A non-working adult can still be an `adult` role but with `is_taxpayer=false`.

### RLS policy shape
```sql
create policy "transactions: members can read"
  on transactions for select
  using (household_id in (
    select household_id from household_members
    where user_id = auth.uid()
  ));

create policy "transactions: adults can write"
  on transactions for insert with check (
    household_id in (
      select household_id from household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );
-- update/delete: same shape with role check
```

Every domain table has equivalent policies. Integration tests assert cross-household isolation explicitly.

## 7. Core user flows

### 7.1 Manual transaction entry (most common)
Bottom-tab "+" → bottom sheet with amount keypad, category chip row, account dropdown, member dropdown (defaults to self). Target: under 5 seconds per entry.

### 7.2 Receipt → transaction (with OCR)
1. Tap "Snap receipt". Camera opens via `navigator.mediaDevices.getUserMedia`.
2. User captures. Image held in memory.
3. Tesseract.js worker runs OCR client-side. Heuristic parser extracts `{merchant, total_cents, date, raw}`. Confidence per field.
4. Confirmation screen: pre-filled fields, low-confidence fields visually flagged. User edits as needed, picks category and member.
5. Single Supabase RPC saves: WebP-compressed image to Storage, `receipts` row, `transactions` row(s) — atomically.

### 7.3 Recurring transactions
User toggles "Schedule this" on any transaction → `recurring_rules` row created. Daily pg_cron job materialises new rows into `transactions` when `next_run_at <= now()`, bumps `next_run_at`. Edits to materialised rows don't affect the template.

### 7.4 Dashboard (mobile)
- Top: this-month net cashflow (large number).
- Budget progress for top 3 categories.
- Quick-add FAB.
- "Tax pulse" tile: running YA relief total vs caps.
- "Zakat pulse" tile (if opted in): projected zakat for the year.

### 7.5 Monthly report
Read from `monthly_snapshots`. Includes totals, by-category/member/account, budget-vs-actual, receipt thumbnails, relief running totals.

### 7.6 Annual tax dashboard (Feb–April peak)
Year-to-date relief tracker grouped by LHDN code, each cap a progress bar. CSV export per relief category (Pro only) to attach to e-Filing.

### 7.7 Zakat dashboard
- **Income view:** running zakat-eligible income for the haul, with 2.5% calc and nisab comparison.
- **Savings view:** user enters current account balances (or pulls from tracked accounts), haul + nisab logic applied.
- **Pay zakat:** deep link to user's state authority portal. The payment itself is recorded as a transaction in `zakat` category with `zakat_treatment = exempt`.

### 7.8 Receipt-only mode (orphan receipts)
User can save a receipt without immediately attaching a transaction. Orphans land in an "Inbox" view for later triage.

## 8. Pricing and gating

### Free — RM 0
- 1 household, up to **2 members**
- Unlimited manual transactions
- **15 receipt photos / month** (Tesseract OCR)
- Up to **3 accounts**, 3 recurring rules
- Budgets per category
- Current-month report only (90-day data retention)
- Top 5 LHDN reliefs tracked
- Zakat calculator (income + savings)

### Pro — RM 9.99/month (or ~RM 89/year)
Everything in Free, plus:
- Up to **6 members**
- **Unlimited receipts**
- LLM-vision OCR (when v1.2 ships)
- Unlimited accounts and recurring rules
- **Full LHDN tax dashboard** (all 15 reliefs)
- CSV export per relief category
- Multi-year history
- Receipt search (OCR text-indexed)
- Email reminders (zakat fitrah, tax deadlines)
- Priority support

### Business — RM 29/month (roadmap, v2)
Pro + freelancer/sole-prop categories, Form B helper, business-vs-personal split, mileage, invoicing, SST tracking, API access.

### Gating strategy
- **Hard limits (blocked):** receipt count, member count, account count, recurring rule count.
- **Feature gates (visible-but-locked):** CSV exports, reliefs 6-15, multi-year history, reminder settings.

## 9. Billing flow (Chip)

1. Upgrade CTA → server creates Chip `Purchase` with `recurring=true` → returns checkout URL.
2. Redirect to Chip-hosted checkout (FPX, card, GrabPay, ShopeePay, Touch 'n Go).
3. On success, Chip redirects to `/billing/success?reference=<id>`. UI shows "Provisioning…" and polls/subscribes via Realtime.
4. Chip POSTs `/api/chip/webhook`. Handler verifies HMAC, deduplicates against `webhook_events.event_id`, updates `subscriptions`.
5. UI sees Realtime update → switches to Pro UX.

**Cancellations:** API call → `cancel_at_period_end=true` → pg_cron sweep at `current_period_end` flips plan to `free`.

**Failed payments:** Chip retries automatically. On first failure mark `status='past_due'` (gate paid features, keep data). After 3-day grace → `cancelled`.

**Webhook idempotency:** `webhook_events.event_id` unique constraint. Second delivery → unique violation → 200 OK.

## 10. Testing strategy

- **Unit (Vitest):** relief cap math, zakat calculations, OCR heuristic parsing, budget queries.
- **Integration (Vitest + local Supabase):** RLS policies. Test that user A cannot read household B's data; that role checks work; that household-scoping holds for every table. Mandatory, written first.
- **E2E (Playwright, mobile viewport):** sign-up → create household → add txn → snap receipt → monthly report. One spec per top-of-funnel flow.
- **Webhook tests:** recorded payload replay, idempotency verification, HMAC failure rejection.

## 11. Observability

- **Sentry** — frontend + Edge Function errors. Free tier.
- **Supabase Logs** — slow queries, RLS denials, auth events.
- **PostHog (cloud free)** — sign-up funnel, OCR success rate, time-to-first-transaction, free→paid conversion.
- **Health endpoint** `/api/health` → checks DB, Storage, Chip reachability. Monitored by Uptime Robot (free).

## 12. Known risks

1. **Tesseract OCR quality on Malaysian thermal receipts is ~50-65% per-field.** UX must visibly flag low-confidence extractions. If alpha feedback is "OCR is useless," the LLM-vision upgrade jumps from v1.2 into v1.1.
2. **RLS bugs leak cross-household data.** This is the worst possible failure mode. Integration tests are non-negotiable and the first deliverable.
3. **Supabase free-tier ceilings:** DB 500 MB, Storage 1 GB, Egress 5 GB/month, 60 concurrent connections. Storage breaks first. Mitigations: WebP compression on upload (target 100–150 KB), archive-after-N-months policy, paid Storage as a Pro feature.
4. **Chip API maturity.** Less polished than Stripe; subscription state-machine corner cases (proration, mid-cycle changes, refunds) need explicit testing.
5. **LHDN relief rules change yearly.** `tax_relief_caps` needs an update process every January. Small admin UI in v1.1.

## 13. Sequencing (rough; final plan from writing-plans)

- **v0.1 (private alpha):** auth, households, manual txns, categories, accounts, monthly report.
- **v0.2:** receipts + Tesseract OCR, budgets, recurring rules.
- **v0.3:** tax dashboard (top 5 reliefs), zakat calculator.
- **v0.4:** Chip subscriptions, free-tier gating, full LHDN reliefs unlocked for Pro.
- **v1.0:** polish, marketing site, public launch.
- **v1.1:** email reminders, CSV exports, receipt search, admin UI for tax/zakat reference data.
- **v1.2:** LLM-vision OCR for Pro tier.
- **v2:** Business tier.

## 14. Open items (resolve before or during implementation planning)

- Product name and domain.
- Final logo / brand direction.
- Default category seed list (English + Bahasa Malaysia).
- LHDN relief code list (current YA 2025 values to seed `tax_relief_caps`).
- Zakat nisab values for current year for each state to seed `zakat_nisab`.
- Email provider final choice (Resend vs Postmark) — both free at our scale; pick one.
