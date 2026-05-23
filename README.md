# Belanjawan

A personal finance app for Malaysian households — track spending, store receipts, generate LHDN tax-relief reports and zakat calculations.

## Repo layout

```
.
├── docs/                # Design specs, decisions, references
│   └── superpowers/
│       └── specs/       # Design specs (dated)
├── web/                 # Next.js application (PWA + desktop)
└── README.md
```

`workers/` and `shared/` may be added later if needed.

## Design

The canonical product design lives at:
[`docs/superpowers/specs/2026-05-23-malaysian-finance-app-design.md`](docs/superpowers/specs/2026-05-23-malaysian-finance-app-design.md)

## Stack

- **Frontend:** Next.js (App Router) + shadcn/ui + Tailwind + TypeScript
- **Backend:** Supabase (Postgres + Auth + Storage + Edge Functions + pg_cron)
- **Payments:** Chip (chip-in.asia)
- **Hosting:** Netlify (frontend), Supabase (backend)
- **OCR:** Tesseract.js (client-side); LLM-vision swap planned for v1.2

---

## Local development

### Prerequisites
- Node ≥ 20
- pnpm ≥ 9 (`npm i -g pnpm`)
- Supabase CLI (`brew install supabase/tap/supabase`)
- Docker running (Supabase CLI uses it for the local stack)

### One-time setup

```bash
# 1. start the local Supabase stack (Postgres + Auth + Mailpit on Docker)
supabase start

# 2. install web dependencies
cd web && pnpm install

# 3. copy env template and fill in values from `supabase start` output
cp .env.example .env.local
# Edit .env.local: paste the anon key and service_role key from `supabase start`.
```

### Day-to-day

```bash
# start local Supabase (if not already running)
supabase start

# run the dev server
cd web && pnpm dev

# in another terminal: run tests
pnpm test                 # unit (vitest, jsdom)
pnpm test:integration     # integration (RLS via local Supabase — requires supabase running)
pnpm test:e2e             # end-to-end (Playwright mobile chromium — needs supabase + dev server)
```

### Auth in local dev
- Sign-up / sign-in use **email + password** (no email confirmation locally — `enable_confirmations=false` in `supabase/config.toml`).
- Visit http://localhost:3000/auth/sign-up to create an account, then create a household, then start logging transactions.

### Useful local URLs
- App: http://localhost:3000
- Supabase Studio (DB browser): http://127.0.0.1:54323
- Mailpit (transactional email viewer; used for password resets, etc.): http://127.0.0.1:54324

### Project layout
- `web/` — Next.js 16 app (App Router) with Tailwind v4 + shadcn (over `@base-ui/react`)
- `supabase/` — local DB config, migrations, and seed data
- `docs/superpowers/specs/` — design specs
- `docs/superpowers/plans/` — implementation plans

### Resetting local data
```bash
# Drop + reapply all migrations + reseed
supabase db reset
```
