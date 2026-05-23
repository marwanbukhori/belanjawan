# Belanjawan v0.1 Foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the smallest meaningful end-to-end slice: a user can sign up, create a household (which auto-creates a "Cash" account), log a manual transaction, and see it in a list. Multi-tenant isolation enforced by RLS from day 1.

**Architecture:** Next.js 16 App Router. React 19 Server Components for reads, Server Actions for writes. Supabase (Postgres + Auth) as the backend. Every domain table has `household_id` and an RLS policy restricting access to household members. Tests are layered: Vitest unit tests for pure logic, Vitest integration tests against a local Supabase stack for RLS verification, and Playwright E2E for the happy path in a mobile viewport.

**Tech Stack:** Next.js 16.2, React 19, TypeScript, **Tailwind CSS v4** (CSS-first config via `@theme` in `globals.css`; no `tailwind.config.ts`), shadcn/ui (New York / neutral; default registry currently uses `@base-ui/react` / base-nova preset, API-compatible with the older Radix-based shadcn), `@supabase/ssr`, `@supabase/supabase-js` v2, Zod, Vitest, React Testing Library, Playwright, pnpm 11+, Supabase CLI (Docker-based local dev stack).

> **Stack note (added during execution):** The plan was written before `create-next-app@latest` defaulted to Next 16 + Tailwind v4. Component imports (`@/components/ui/...`) and APIs are the same. References to `tailwind.config.ts` below are obsolete — Tailwind v4 lives in CSS. Theme tokens are defined inside `globals.css` via `@theme {}` blocks (already done by `shadcn@latest init`).

**Out of scope for this plan (separate plans will cover):** receipt capture and Tesseract OCR, budgets, recurring transactions, tax-relief dashboard, zakat module, Chip subscriptions and free-tier gating, monthly snapshots, marketing pages, Sentry/PostHog/Uptime Robot, native PWA install prompt, multi-language toggle.

**Reference:** [`docs/superpowers/specs/2026-05-23-malaysian-finance-app-design.md`](../specs/2026-05-23-malaysian-finance-app-design.md)

---

## File structure created by this plan

```
.
├── supabase/
│   ├── config.toml
│   ├── seed.sql                         # default global categories
│   └── migrations/
│       ├── 0001_identity.sql            # profiles, households, members, invites + trigger
│       ├── 0002_identity_rls.sql        # RLS policies for identity tables
│       ├── 0003_money.sql               # accounts, categories, transactions
│       └── 0004_money_rls.sql           # RLS + balance trigger
└── web/
    ├── package.json
    ├── next.config.ts                     # Next 16 uses .ts (was .mjs)
    ├── tsconfig.json
    # tailwind.config.ts removed — Tailwind v4 uses CSS-first @theme in globals.css
    ├── postcss.config.mjs                 # @tailwindcss/postcss plugin
    ├── components.json
    ├── vitest.config.ts
    ├── playwright.config.ts
    ├── .env.example
    ├── public/
    ├── src/
    │   ├── middleware.ts                 # Supabase session cookie refresh
    │   ├── app/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx                  # redirect
    │   │   ├── auth/
    │   │   │   ├── sign-in/page.tsx
    │   │   │   ├── sign-up/page.tsx
    │   │   │   ├── check-email/page.tsx
    │   │   │   └── callback/route.ts
    │   │   ├── onboarding/
    │   │   │   ├── page.tsx              # choose create / join
    │   │   │   ├── create/page.tsx
    │   │   │   └── join/[token]/page.tsx
    │   │   └── (app)/
    │   │       ├── layout.tsx            # shell (mobile bottom nav, desktop sidebar)
    │   │       ├── page.tsx              # dashboard (minimal v0.1)
    │   │       ├── transactions/
    │   │       │   ├── page.tsx
    │   │       │   └── new/page.tsx
    │   │       ├── accounts/page.tsx
    │   │       └── settings/page.tsx
    │   ├── components/
    │   │   ├── ui/                        # shadcn-generated
    │   │   ├── shell/
    │   │   │   ├── bottom-nav.tsx
    │   │   │   └── sidebar.tsx
    │   │   ├── auth/
    │   │   │   └── magic-link-form.tsx
    │   │   └── txn/
    │   │       ├── txn-form.tsx
    │   │       └── txn-list.tsx
    │   └── lib/
    │       ├── supabase/
    │       │   ├── client.ts              # browser client
    │       │   ├── server.ts              # RSC / action client
    │       │   └── service.ts             # admin (used only in tests + triggers)
    │       ├── auth/
    │       │   └── require-session.ts
    │       ├── households/
    │       │   ├── actions.ts             # create, join, invite
    │       │   └── queries.ts
    │       ├── transactions/
    │       │   ├── actions.ts
    │       │   ├── queries.ts
    │       │   └── schema.ts              # zod
    │       └── money.ts                   # cents <-> MYR
    └── tests/
        ├── unit/
        │   ├── money.test.ts
        │   └── transactions-schema.test.ts
        ├── integration/
        │   ├── helpers/
        │   │   └── make-user.ts
        │   ├── rls-identity.test.ts
        │   └── rls-money.test.ts
        └── e2e/
            └── sign-up-and-log-txn.spec.ts
```

---

## Task 0: Prerequisites

**Files:** none — this is environment setup.

- [ ] **Step 1: Install pnpm globally if missing**

```bash
which pnpm || npm install -g pnpm
pnpm --version
```

Expected: a version string >= 9.

- [ ] **Step 2: Install Supabase CLI**

```bash
brew install supabase/tap/supabase
supabase --version
```

Expected: a version string >= 1.200.

- [ ] **Step 3: Verify Docker is running**

```bash
docker info >/dev/null 2>&1 && echo OK || echo "Start Docker Desktop"
```

Expected: `OK`. Supabase CLI requires Docker to run the local stack.

- [ ] **Step 4: Confirm Node >= 20**

```bash
node --version
```

Expected: `v20.x` or `v22.x`.

---

## Task 1: Scaffold the Next.js application

**Files:**
- Create: `web/package.json`, `web/next.config.ts`, `web/tsconfig.json`, `web/postcss.config.mjs`, `web/src/app/{layout,page}.tsx`, `web/src/app/globals.css`, `web/public/*`, `web/eslint.config.mjs`
- (No `tailwind.config.ts` under Tailwind v4 — config lives in `globals.css`.)

- [ ] **Step 1: Run create-next-app into `web/`**

```bash
pnpm dlx create-next-app@latest web \
  --ts --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-pnpm --no-turbopack
```

Expected: a `web/` directory is created with `package.json`, `tsconfig.json`, etc.

- [ ] **Step 2: Verify dev server boots**

```bash
cd web && pnpm dev
```

Open `http://localhost:3000` in a browser. Expected: the default Next.js welcome page renders.

- [ ] **Step 3: Stop the dev server** (`Ctrl-C`).

- [ ] **Step 4: Replace the default homepage with a temporary placeholder so we have something deterministic to test against later**

Edit `web/src/app/page.tsx` to:

```tsx
export default function Home() {
  return (
    <main className="min-h-dvh flex items-center justify-center">
      <h1 className="text-2xl font-semibold">Belanjawan</h1>
    </main>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add web/
git commit -m "feat: scaffold next.js app (typescript + tailwind + app router)"
```

---

## Task 2: Initialize shadcn/ui and install base components

**Files:**
- Create: `web/components.json`
- Create: `web/src/components/ui/{button,input,label,card,form,dialog,sheet,tabs,dropdown-menu,select,sonner,separator,badge}.tsx`
- Modify: `web/src/app/globals.css`, `web/tailwind.config.ts`

- [ ] **Step 1: Initialize shadcn**

```bash
cd web && pnpm dlx shadcn@latest init
```

Interactive prompts — answer:
- TypeScript: **yes**
- Style: **New York**
- Base color: **Neutral**
- CSS variables: **yes**

Expected: `components.json` created, `globals.css` updated with CSS variables, `tailwind.config.ts` updated.

- [ ] **Step 2: Install base components**

```bash
pnpm dlx shadcn@latest add button input label card form dialog sheet tabs dropdown-menu select sonner separator badge
```

Expected: files appear under `src/components/ui/`.

- [ ] **Step 3: Verify build**

```bash
pnpm build
```

Expected: build succeeds with no errors.

- [ ] **Step 4: Commit**

```bash
git add web/
git commit -m "feat: shadcn/ui init + base components"
```

---

## Task 3: Initialize the local Supabase stack

**Files:**
- Create: `supabase/config.toml`, `supabase/seed.sql`

- [ ] **Step 1: Run `supabase init` at the repo root**

```bash
cd /Users/marwanbukhori/player1 && supabase init
```

Answer prompts: VS Code settings = no, Deno = no (we'll use Edge Functions later).

Expected: `supabase/` directory created with `config.toml`.

- [ ] **Step 2: Start the local stack**

```bash
supabase start
```

Expected: a table of URLs (API, Studio, Inbucket for email). Note the **anon key**, **service role key**, and **DB URL** in the output — you'll need them.

- [ ] **Step 3: Open Studio at the printed URL** (typically `http://127.0.0.1:54323`)

Confirm it loads.

- [ ] **Step 4: Create `web/.env.example`**

```
# Local Supabase
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<copy from `supabase start` output>
SUPABASE_SERVICE_ROLE_KEY=<copy from `supabase start` output>

# Public app URL (used for magic-link redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- [ ] **Step 5: Create `web/.env.local`** (gitignored) with the *real* values from `supabase start`.

- [ ] **Step 6: Commit**

```bash
git add supabase/ web/.env.example
git commit -m "chore: initialize local supabase stack"
```

---

## Task 4: Configure Vitest for unit + integration tests

**Files:**
- Create: `web/vitest.config.ts`, `web/tests/setup.ts`, `web/tests/unit/smoke.test.ts`
- Modify: `web/package.json` (scripts + devDeps)

- [ ] **Step 1: Install dependencies**

```bash
cd web && pnpm add -D vitest @vitest/coverage-v8 @vitejs/plugin-react jsdom \
  @testing-library/react @testing-library/jest-dom @testing-library/user-event \
  dotenv
```

- [ ] **Step 2: Write `web/vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    coverage: { provider: 'v8', reporter: ['text', 'html'] },
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
```

- [ ] **Step 3: Write `web/tests/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 4: Write a failing smoke test**

`web/tests/unit/smoke.test.ts`:

```ts
import { describe, it, expect } from 'vitest';

describe('smoke', () => {
  it('passes basic math', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 5: Add scripts to `web/package.json`**

Inside `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest",
"test:coverage": "vitest run --coverage"
```

- [ ] **Step 6: Run tests**

```bash
pnpm test
```

Expected: 1 test passes.

- [ ] **Step 7: Commit**

```bash
git add web/
git commit -m "test: configure vitest + smoke test"
```

---

## Task 5: Configure Playwright for E2E tests

**Files:**
- Create: `web/playwright.config.ts`, `web/tests/e2e/.gitkeep`
- Modify: `web/package.json`

- [ ] **Step 1: Install Playwright**

```bash
cd web && pnpm add -D @playwright/test
pnpm dlx playwright install chromium
```

- [ ] **Step 2: Write `web/playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
```

- [ ] **Step 3: Add `test:e2e` script to `package.json`**

```json
"test:e2e": "playwright test"
```

- [ ] **Step 4: Create placeholder so the directory exists**

```bash
mkdir -p tests/e2e && touch tests/e2e/.gitkeep
```

- [ ] **Step 5: Commit**

```bash
git add web/
git commit -m "test: configure playwright (mobile chromium)"
```

---

## Task 6: Supabase SSR clients

**Files:**
- Create: `web/src/lib/supabase/client.ts`, `web/src/lib/supabase/server.ts`, `web/src/lib/supabase/service.ts`

- [ ] **Step 1: Install Supabase libs**

```bash
cd web && pnpm add @supabase/supabase-js @supabase/ssr
```

- [ ] **Step 2: Write the browser client `web/src/lib/supabase/client.ts`**

```ts
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

- [ ] **Step 3: Write the server client `web/src/lib/supabase/server.ts`**

```ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // called from RSC; cookies will be set via middleware
          }
        },
      },
    },
  );
}
```

- [ ] **Step 4: Write the service client `web/src/lib/supabase/service.ts`** (used only in trusted server contexts: tests, migrations, certain triggers)

```ts
import { createClient as createBase } from '@supabase/supabase-js';

export function createServiceClient() {
  return createBase(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
```

- [ ] **Step 5: TypeScript compile check**

```bash
pnpm tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 6: Commit**

```bash
git add web/
git commit -m "feat(supabase): browser, server, and service clients"
```

---

## Task 7: Session middleware

**Files:**
- Create: `web/src/middleware.ts`

- [ ] **Step 1: Write `web/src/middleware.ts`**

```ts
import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  // Routes that require auth: /onboarding/*, anything inside (app)
  const needsAuth =
    path.startsWith('/onboarding') ||
    path.startsWith('/app') ||
    path === '/settings';

  if (needsAuth && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/sign-in';
    url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg)).*)'],
};
```

- [ ] **Step 2: Compile check**

```bash
pnpm tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add web/src/middleware.ts
git commit -m "feat(auth): session middleware with route protection"
```

---

## Task 8: Identity schema migration

**Files:**
- Create: `supabase/migrations/0001_identity.sql`

- [ ] **Step 1: Write the migration**

```sql
-- supabase/migrations/0001_identity.sql

-- 1. profiles: 1:1 with auth.users
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  default_household_id uuid,
  locale text not null default 'en-MY' check (locale in ('en-MY', 'ms-MY')),
  state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. households
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  base_currency char(3) not null default 'MYR',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 3. household_members
create type public.household_role as enum ('owner', 'adult', 'viewer');

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.household_role not null default 'adult',
  is_taxpayer boolean not null default true,
  display_name_in_household text,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index on public.household_members (user_id);

-- 4. household_invites
create table public.household_invites (
  token text primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  role public.household_role not null default 'adult',
  created_by uuid not null references public.profiles(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 5. trigger: create profile row on auth.users insert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. helper function: list household_ids the calling user is a member of
create or replace function public.user_household_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id from public.household_members
  where user_id = auth.uid();
$$;
```

- [ ] **Step 2: Apply locally**

```bash
cd /Users/marwanbukhori/player1 && supabase db reset
```

This resets the local DB and re-applies all migrations. Expected: no errors.

- [ ] **Step 3: Verify in Studio**

Open Studio (`http://127.0.0.1:54323`), check that the four tables exist.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0001_identity.sql
git commit -m "feat(db): identity tables (profiles, households, members, invites)"
```

---

## Task 9: Identity RLS policies

**Files:**
- Create: `supabase/migrations/0002_identity_rls.sql`

- [ ] **Step 1: Write the policies**

```sql
-- supabase/migrations/0002_identity_rls.sql

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;

-- profiles: a user can read their own row + rows of co-members
create policy "profiles: self readable"
  on public.profiles for select
  using (id = auth.uid());

create policy "profiles: co-members readable"
  on public.profiles for select
  using (
    id in (
      select user_id from public.household_members
      where household_id in (select public.user_household_ids())
    )
  );

create policy "profiles: self updatable"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- households: members can read; owners can update
create policy "households: members readable"
  on public.households for select
  using (id in (select public.user_household_ids()));

create policy "households: anyone authenticated can insert (becomes creator)"
  on public.households for insert
  with check (created_by = auth.uid());

create policy "households: owners updatable"
  on public.households for update
  using (
    id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
  );

-- household_members: members can see other members
create policy "household_members: members readable"
  on public.household_members for select
  using (household_id in (select public.user_household_ids()));

create policy "household_members: self-insert when joining"
  on public.household_members for insert
  with check (user_id = auth.uid());

create policy "household_members: owners can manage"
  on public.household_members for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
  );

create policy "household_members: owners can delete (except self)"
  on public.household_members for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
    and user_id <> auth.uid()
  );

-- household_invites: members of the household can read; owners can create
create policy "household_invites: members readable"
  on public.household_invites for select
  using (household_id in (select public.user_household_ids()));

create policy "household_invites: owners can create"
  on public.household_invites for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role = 'owner'
    )
    and created_by = auth.uid()
  );

-- household_invites: special policy for redemption — anyone can read by token to validate
-- (used by the join flow before the user is a member). Token is the secret.
create policy "household_invites: token-readable for redemption"
  on public.household_invites for select
  using (used_at is null and expires_at > now());

-- household_invites: anyone authenticated may mark an invite used (via secure function below)
create policy "household_invites: redeemer can mark used"
  on public.household_invites for update
  using (used_at is null and expires_at > now())
  with check (used_by = auth.uid() and used_at is not null);
```

- [ ] **Step 2: Apply**

```bash
supabase db reset
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0002_identity_rls.sql
git commit -m "feat(db): RLS policies for identity tables"
```

---

## Task 10: Integration test — identity RLS isolation

**Files:**
- Create: `web/tests/integration/helpers/make-user.ts`
- Create: `web/tests/integration/rls-identity.test.ts`
- Modify: `web/vitest.config.ts` (add integration config), `web/package.json`

- [ ] **Step 1: Update `vitest.config.ts` to support integration tests**

Replace the file with:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const integration = process.env.VITEST_MODE === 'integration';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: integration ? 'node' : 'jsdom',
    setupFiles: integration ? [] : ['./tests/setup.ts'],
    include: integration
      ? ['tests/integration/**/*.test.ts']
      : ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    testTimeout: integration ? 30_000 : 5_000,
    pool: integration ? 'forks' : 'threads',
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
```

- [ ] **Step 2: Add integration script to `package.json`**

```json
"test:integration": "VITEST_MODE=integration vitest run"
```

- [ ] **Step 3: Write `web/tests/integration/helpers/make-user.ts`**

```ts
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function makeUser(opts: { displayName?: string } = {}) {
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });
  const email = `test-${randomUUID()}@belanjawan.test`;
  const password = randomUUID();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: opts.displayName ?? 'Test User' },
  });
  if (error || !data.user) throw error ?? new Error('createUser failed');

  // sign in as this user to get a regular client
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const { error: signInError } = await userClient.auth.signInWithPassword({
    email,
    password,
  });
  if (signInError) throw signInError;

  return { id: data.user.id, email, client: userClient, admin };
}

export async function deleteUser(admin: ReturnType<typeof createClient>, id: string) {
  // @ts-expect-error: admin client typing
  await admin.auth.admin.deleteUser(id);
}
```

- [ ] **Step 4: Write the failing test `web/tests/integration/rls-identity.test.ts`**

```ts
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
```

- [ ] **Step 5: Run the test, expect it to pass**

```bash
cd web && pnpm test:integration
```

Expected: 2 tests pass. (If they fail with "fetch failed", make sure `supabase start` is running.)

- [ ] **Step 6: Commit**

```bash
git add web/
git commit -m "test(rls): identity isolation between users"
```

---

## Task 11: Sign-in / sign-up pages (magic link)

**Files:**
- Create: `web/src/components/auth/magic-link-form.tsx`
- Create: `web/src/app/auth/sign-in/page.tsx`
- Create: `web/src/app/auth/sign-up/page.tsx`
- Create: `web/src/app/auth/check-email/page.tsx`

- [ ] **Step 1: Write `web/src/components/auth/magic-link-form.tsx`**

```tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export function MagicLinkForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        shouldCreateUser: mode === 'sign-up',
      },
    });

    setPending(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    router.push('/auth/check-email');
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Sending…' : 'Send magic link'}
      </Button>
    </form>
  );
}
```

- [ ] **Step 2: Write `web/src/app/auth/sign-in/page.tsx`**

```tsx
import Link from 'next/link';
import { MagicLinkForm } from '@/components/auth/magic-link-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SignInPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>We’ll email you a magic link.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <MagicLinkForm mode="sign-in" />
          <p className="text-sm text-muted-foreground text-center">
            New here?{' '}
            <Link href="/auth/sign-up" className="underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
```

- [ ] **Step 3: Write `web/src/app/auth/sign-up/page.tsx`**

```tsx
import Link from 'next/link';
import { MagicLinkForm } from '@/components/auth/magic-link-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SignUpPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Create your Belanjawan account</CardTitle>
          <CardDescription>Free forever. Upgrade anytime.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <MagicLinkForm mode="sign-up" />
          <p className="text-sm text-muted-foreground text-center">
            Already have an account?{' '}
            <Link href="/auth/sign-in" className="underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
```

- [ ] **Step 4: Write `web/src/app/auth/check-email/page.tsx`**

```tsx
export default function CheckEmailPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6 text-center">
      <div>
        <h1 className="text-xl font-semibold mb-2">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          We sent you a link. Click it to finish signing in.
        </p>
      </div>
    </main>
  );
}
```

- [ ] **Step 5: Mount the Sonner toaster in root layout**

Modify `web/src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'Belanjawan',
  description: 'Personal finance for Malaysian households',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-MY">
      <body className="antialiased">
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Build check**

```bash
cd web && pnpm build
```

Expected: build succeeds.

- [ ] **Step 7: Commit**

```bash
git add web/
git commit -m "feat(auth): sign-in / sign-up pages with magic link"
```

---

## Task 12: Auth callback route

**Files:**
- Create: `web/src/app/auth/callback/route.ts`

- [ ] **Step 1: Write the route handler**

```ts
import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/app';

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/sign-in?error=missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/auth/sign-in?error=${encodeURIComponent(error.message)}`);
  }

  // Check whether the user has a household already
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${origin}/auth/sign-in?error=no_user`);
  }

  const { data: memberships } = await supabase
    .from('household_members')
    .select('household_id')
    .limit(1);

  const destination = memberships && memberships.length > 0 ? next : '/onboarding';
  return NextResponse.redirect(`${origin}${destination}`);
}
```

- [ ] **Step 2: Build check**

```bash
pnpm build
```

- [ ] **Step 3: Manually verify the full flow**

```bash
pnpm dev
```

Visit `http://localhost:3000/auth/sign-up`, enter an email. Then open Inbucket (`http://127.0.0.1:54324` — local Supabase mailbox) and click the magic link. Confirm redirect to `/onboarding`.

- [ ] **Step 4: Commit**

```bash
git add web/
git commit -m "feat(auth): callback route exchanges code and routes new users to onboarding"
```

---

## Task 13: Onboarding choose page

**Files:**
- Create: `web/src/app/onboarding/page.tsx`

- [ ] **Step 1: Write the page**

```tsx
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // If already a member, skip onboarding
  const { data: memberships } = await supabase
    .from('household_members')
    .select('household_id')
    .limit(1);
  if (memberships && memberships.length > 0) redirect('/app');

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome to Belanjawan</CardTitle>
          <CardDescription>
            Start a new household, or join an existing one if someone invited you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button asChild className="w-full">
            <Link href="/onboarding/create">Create a household</Link>
          </Button>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/onboarding/join">I have an invite</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add web/src/app/onboarding/page.tsx
git commit -m "feat(onboarding): chooser page"
```

---

## Task 14: Create household — page, action, and default account

**Files:**
- Create: `web/src/app/onboarding/create/page.tsx`
- Create: `web/src/lib/households/actions.ts`

- [ ] **Step 1: Write the server action `web/src/lib/households/actions.ts`**

```ts
'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function createHouseholdAction(formData: FormData) {
  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { error: 'Household name is required.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // 1. household
  const { data: household, error: hErr } = await supabase
    .from('households')
    .insert({ name, created_by: user.id })
    .select('id')
    .single();
  if (hErr || !household) return { error: hErr?.message ?? 'Failed to create household.' };

  // 2. self as owner
  const { error: mErr } = await supabase
    .from('household_members')
    .insert({ household_id: household.id, user_id: user.id, role: 'owner' });
  if (mErr) return { error: mErr.message };

  // 3. default Cash account (so user can log a txn immediately)
  const { error: aErr } = await supabase.from('accounts').insert({
    household_id: household.id,
    name: 'Cash',
    kind: 'cash',
  });
  if (aErr) return { error: aErr.message };

  // 4. set as default household on profile
  await supabase
    .from('profiles')
    .update({ default_household_id: household.id })
    .eq('id', user.id);

  redirect('/app');
}
```

- [ ] **Step 2: Write the page `web/src/app/onboarding/create/page.tsx`**

```tsx
'use client';

import { useState, useTransition } from 'react';
import { createHouseholdAction } from '@/lib/households/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function CreateHouseholdPage() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Name your household</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={(formData) =>
              startTransition(async () => {
                const result = await createHouseholdAction(formData);
                if (result?.error) {
                  setError(result.error);
                  toast.error(result.error);
                }
              })
            }
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="name">Household name</Label>
              <Input id="name" name="name" placeholder="The Bukhori Family" required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Creating…' : 'Create household'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add web/
git commit -m "feat(onboarding): create household + default account"
```

(Note: the `accounts` table is created in Task 17. Until that task lands, this action will fail. We sequence the schema-then-flow in this order because the auth and identity layer needs to be working before money tables ship — a deliberate split. We'll add an integration test in Task 18 after money tables exist.)

---

## Task 15: Join household via invite token

**Files:**
- Create: `web/src/app/onboarding/join/page.tsx` (paste-token page)
- Create: `web/src/app/onboarding/join/[token]/page.tsx` (direct-link page)
- Modify: `web/src/lib/households/actions.ts` (add `joinHouseholdAction`)

- [ ] **Step 1: Add `joinHouseholdAction` to `web/src/lib/households/actions.ts`**

Append:

```ts
export async function joinHouseholdAction(formData: FormData) {
  const token = String(formData.get('token') ?? '').trim();
  if (!token) return { error: 'Invite token required.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/sign-in');

  // 1. look up the invite (RLS allows reading unused, unexpired invites by anyone)
  const { data: invite, error: iErr } = await supabase
    .from('household_invites')
    .select('token, household_id, role, expires_at, used_at')
    .eq('token', token)
    .maybeSingle();

  if (iErr) return { error: iErr.message };
  if (!invite) return { error: 'Invite not found or expired.' };
  if (invite.used_at) return { error: 'Invite already used.' };
  if (new Date(invite.expires_at) <= new Date()) return { error: 'Invite expired.' };

  // 2. add member
  const { error: mErr } = await supabase.from('household_members').insert({
    household_id: invite.household_id,
    user_id: user.id,
    role: invite.role,
  });
  if (mErr) return { error: mErr.message };

  // 3. mark invite used
  await supabase
    .from('household_invites')
    .update({ used_at: new Date().toISOString(), used_by: user.id })
    .eq('token', token);

  // 4. set as default household
  await supabase
    .from('profiles')
    .update({ default_household_id: invite.household_id })
    .eq('id', user.id);

  redirect('/app');
}
```

- [ ] **Step 2: Write `web/src/app/onboarding/join/page.tsx`** (paste flow)

```tsx
'use client';

import { useState, useTransition } from 'react';
import { joinHouseholdAction } from '@/lib/households/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function JoinHouseholdPage() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Join a household</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={(formData) =>
              startTransition(async () => {
                const result = await joinHouseholdAction(formData);
                if (result?.error) {
                  setError(result.error);
                  toast.error(result.error);
                }
              })
            }
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="token">Invite token</Label>
              <Input id="token" name="token" placeholder="e.g. inv_abcd1234" required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Joining…' : 'Join'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
```

- [ ] **Step 3: Write `web/src/app/onboarding/join/[token]/page.tsx`** (direct-link auto-fill)

```tsx
'use client';

import { useEffect, useState, useTransition } from 'react';
import { useParams } from 'next/navigation';
import { joinHouseholdAction } from '@/lib/households/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function JoinByTokenPage() {
  const { token } = useParams<{ token: string }>();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Join household · Belanjawan';
  }, []);

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Confirm join</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Token: <code>{token}</code></p>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <form
            action={(formData) => {
              formData.set('token', token);
              startTransition(async () => {
                const result = await joinHouseholdAction(formData);
                if (result?.error) {
                  setError(result.error);
                  toast.error(result.error);
                }
              });
            }}
          >
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Joining…' : 'Accept invite'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add web/
git commit -m "feat(onboarding): join household via invite token"
```

---

## Task 16: App shell — bottom nav + sidebar

**Files:**
- Create: `web/src/app/(app)/layout.tsx`
- Create: `web/src/app/(app)/page.tsx`
- Create: `web/src/components/shell/bottom-nav.tsx`
- Create: `web/src/components/shell/sidebar.tsx`
- Create: `web/src/lib/households/queries.ts`

- [ ] **Step 1: Write `web/src/lib/households/queries.ts`**

```ts
import { createClient } from '@/lib/supabase/server';

export async function getCurrentHousehold() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('default_household_id')
    .eq('id', user.id)
    .single();

  const householdId = profile?.default_household_id;
  if (!householdId) return null;

  const { data: household } = await supabase
    .from('households')
    .select('id, name')
    .eq('id', householdId)
    .single();

  return household;
}
```

- [ ] **Step 2: Write `web/src/components/shell/bottom-nav.tsx`**

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/app', label: 'Home' },
  { href: '/app/transactions', label: 'Txns' },
  { href: '/app/accounts', label: 'Accounts' },
  { href: '/app/settings', label: 'More' },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="md:hidden fixed inset-x-0 bottom-0 border-t bg-background z-50">
      <ul className="grid grid-cols-4">
        {items.map((it) => {
          const active = pathname === it.href || pathname.startsWith(it.href + '/');
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                className={cn(
                  'flex items-center justify-center py-3 text-sm',
                  active ? 'text-foreground font-medium' : 'text-muted-foreground',
                )}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
```

- [ ] **Step 3: Write `web/src/components/shell/sidebar.tsx`**

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/app', label: 'Dashboard' },
  { href: '/app/transactions', label: 'Transactions' },
  { href: '/app/accounts', label: 'Accounts' },
  { href: '/app/settings', label: 'Settings' },
];

export function Sidebar({ householdName }: { householdName: string }) {
  const pathname = usePathname();
  return (
    <aside className="hidden md:flex md:flex-col w-60 border-r min-h-dvh">
      <div className="p-4 border-b">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">Household</p>
        <p className="font-medium">{householdName}</p>
      </div>
      <nav className="p-2 flex-1">
        <ul className="space-y-1">
          {items.map((it) => {
            const active = pathname === it.href || pathname.startsWith(it.href + '/');
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  className={cn(
                    'block px-3 py-2 rounded-md text-sm',
                    active ? 'bg-accent text-accent-foreground font-medium' : 'hover:bg-accent/50',
                  )}
                >
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
```

- [ ] **Step 4: Write `web/src/app/(app)/layout.tsx`**

```tsx
import { redirect } from 'next/navigation';
import { getCurrentHousehold } from '@/lib/households/queries';
import { Sidebar } from '@/components/shell/sidebar';
import { BottomNav } from '@/components/shell/bottom-nav';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const household = await getCurrentHousehold();
  if (!household) redirect('/onboarding');

  return (
    <div className="flex min-h-dvh">
      <Sidebar householdName={household.name} />
      <div className="flex-1 pb-16 md:pb-0">{children}</div>
      <BottomNav />
    </div>
  );
}
```

- [ ] **Step 5: Write a placeholder dashboard `web/src/app/(app)/page.tsx`**

```tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  return (
    <main className="p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-muted-foreground">
        Welcome to Belanjawan. Add your first transaction to get started.
      </p>
      <Button asChild>
        <Link href="/app/transactions/new">Add transaction</Link>
      </Button>
    </main>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add web/
git commit -m "feat(app): shell with bottom nav + sidebar, dashboard placeholder"
```

---

## Task 17: Money schema migration

**Files:**
- Create: `supabase/migrations/0003_money.sql`

- [ ] **Step 1: Write the migration**

```sql
-- supabase/migrations/0003_money.sql

create type public.account_kind as enum ('bank', 'ewallet', 'cash', 'card');
create type public.category_kind as enum ('expense', 'income', 'transfer');
create type public.zakat_treatment as enum ('income', 'savings', 'exempt', 'none');
create type public.txn_direction as enum ('debit', 'credit');

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  kind public.account_kind not null,
  current_balance_cents bigint not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.accounts (household_id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households(id) on delete cascade, -- null = global default
  name text not null,
  name_ms text,
  kind public.category_kind not null,
  tax_relief_code text,  -- references tax_relief_codes.code in v0.3
  zakat_treatment public.zakat_treatment not null default 'none',
  icon text,
  color text,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.categories (household_id);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  member_id uuid not null references public.profiles(id),
  amount_cents bigint not null check (amount_cents > 0),
  direction public.txn_direction not null,
  occurred_at timestamptz not null default now(),
  description text not null default '',
  notes text,
  is_business boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.transactions (household_id, occurred_at desc);
create index on public.transactions (account_id);
create index on public.transactions (category_id);
create index on public.transactions (member_id);
```

- [ ] **Step 2: Apply**

```bash
supabase db reset
```

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0003_money.sql
git commit -m "feat(db): money tables (accounts, categories, transactions)"
```

---

## Task 18: Money RLS + balance trigger + seed defaults

**Files:**
- Create: `supabase/migrations/0004_money_rls.sql`
- Create: `supabase/seed.sql`

- [ ] **Step 1: Write `supabase/migrations/0004_money_rls.sql`**

```sql
-- supabase/migrations/0004_money_rls.sql

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

-- accounts
create policy "accounts: members readable"
  on public.accounts for select
  using (household_id in (select public.user_household_ids()));

create policy "accounts: adults writable"
  on public.accounts for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "accounts: adults updatable"
  on public.accounts for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "accounts: adults deletable"
  on public.accounts for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- categories: global defaults (household_id is null) readable by everyone; household-owned by members
create policy "categories: global readable"
  on public.categories for select
  using (household_id is null);

create policy "categories: household readable"
  on public.categories for select
  using (household_id in (select public.user_household_ids()));

create policy "categories: adults writable"
  on public.categories for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "categories: adults updatable"
  on public.categories for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- transactions
create policy "transactions: members readable"
  on public.transactions for select
  using (household_id in (select public.user_household_ids()));

create policy "transactions: adults writable"
  on public.transactions for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "transactions: adults updatable"
  on public.transactions for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "transactions: adults deletable"
  on public.transactions for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- balance trigger: maintain accounts.current_balance_cents
create or replace function public.tg_update_account_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  signed_delta bigint;
begin
  if tg_op = 'INSERT' then
    signed_delta := case new.direction when 'credit' then new.amount_cents else -new.amount_cents end;
    update public.accounts
      set current_balance_cents = current_balance_cents + signed_delta
      where id = new.account_id;
    return new;
  elsif tg_op = 'DELETE' then
    signed_delta := case old.direction when 'credit' then old.amount_cents else -old.amount_cents end;
    update public.accounts
      set current_balance_cents = current_balance_cents - signed_delta
      where id = old.account_id;
    return old;
  elsif tg_op = 'UPDATE' then
    -- reverse old, apply new
    update public.accounts
      set current_balance_cents = current_balance_cents
        - case old.direction when 'credit' then old.amount_cents else -old.amount_cents end
      where id = old.account_id;
    update public.accounts
      set current_balance_cents = current_balance_cents
        + case new.direction when 'credit' then new.amount_cents else -new.amount_cents end
      where id = new.account_id;
    return new;
  end if;
  return null;
end;
$$;

create trigger on_transactions_change
  after insert or update or delete on public.transactions
  for each row execute function public.tg_update_account_balance();
```

- [ ] **Step 2: Write `supabase/seed.sql`** with 15 default categories

```sql
-- supabase/seed.sql

-- Global default categories (household_id null). Selected by all households.
insert into public.categories (household_id, name, name_ms, kind, zakat_treatment, icon) values
  (null, 'Groceries',       'Barangan dapur',  'expense', 'none', '🛒'),
  (null, 'Dining',          'Makan luar',      'expense', 'none', '🍽️'),
  (null, 'Transport',       'Pengangkutan',    'expense', 'none', '🚗'),
  (null, 'Petrol',          'Petrol',          'expense', 'none', '⛽'),
  (null, 'Utilities',       'Utiliti',         'expense', 'none', '💡'),
  (null, 'Rent / Mortgage', 'Sewa / Pinjaman', 'expense', 'none', '🏠'),
  (null, 'Medical',         'Perubatan',       'expense', 'none', '💊'),
  (null, 'Education',       'Pendidikan',      'expense', 'none', '📚'),
  (null, 'Insurance',       'Insurans',        'expense', 'none', '🛡️'),
  (null, 'Lifestyle',       'Gaya hidup',      'expense', 'none', '🎟️'),
  (null, 'Donations',       'Sumbangan',       'expense', 'exempt', '🎁'),
  (null, 'Zakat',           'Zakat',           'expense', 'exempt', '🕌'),
  (null, 'Other expense',   'Lain-lain',       'expense', 'none', '🧾'),
  (null, 'Salary',          'Gaji',            'income', 'income', '💼'),
  (null, 'Other income',    'Pendapatan lain', 'income', 'income', '💰');
```

- [ ] **Step 3: Apply (resets DB and re-runs seed)**

```bash
supabase db reset
```

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0004_money_rls.sql supabase/seed.sql
git commit -m "feat(db): money RLS, balance trigger, seed default categories"
```

---

## Task 19: Integration test — money RLS isolation

**Files:**
- Modify: `web/tests/integration/helpers/make-user.ts` (add `makeUserWithHousehold`)
- Create: `web/tests/integration/rls-money.test.ts`

- [ ] **Step 1: Extend `make-user.ts`**

Append:

```ts
export async function makeUserWithHousehold(name: string) {
  const u = await makeUser({ displayName: name });

  // Create a household via service role (bypasses RLS for setup)
  const { data: hh, error: hErr } = await u.admin
    .from('households')
    .insert({ name: `${name}'s house`, created_by: u.id })
    .select('id')
    .single();
  if (hErr || !hh) throw hErr ?? new Error('household create failed');

  const { error: mErr } = await u.admin
    .from('household_members')
    .insert({ household_id: hh.id, user_id: u.id, role: 'owner' });
  if (mErr) throw mErr;

  const { data: acct, error: aErr } = await u.admin
    .from('accounts')
    .insert({ household_id: hh.id, name: 'Cash', kind: 'cash' })
    .select('id')
    .single();
  if (aErr || !acct) throw aErr ?? new Error('account create failed');

  return { ...u, householdId: hh.id, accountId: acct.id };
}
```

- [ ] **Step 2: Write the failing test**

```ts
// web/tests/integration/rls-money.test.ts
import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';
import { makeUserWithHousehold, deleteUser } from './helpers/make-user';

beforeAll(() => {
  config({ path: '.env.local' });
});

describe('RLS — money tables', () => {
  it('user A cannot read user B’s transactions', async () => {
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
```

- [ ] **Step 3: Run, expect green**

```bash
pnpm test:integration
```

Expected: all integration tests pass.

- [ ] **Step 4: Commit**

```bash
git add web/
git commit -m "test(rls): money table isolation + balance trigger"
```

---

## Task 20: Money utility (cents <-> MYR)

**Files:**
- Create: `web/src/lib/money.ts`
- Create: `web/tests/unit/money.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// web/tests/unit/money.test.ts
import { describe, it, expect } from 'vitest';
import { parseMyrToCents, formatCentsAsMyr, formatCentsCompact } from '@/lib/money';

describe('parseMyrToCents', () => {
  it.each([
    ['12.34', 1234],
    ['12', 1200],
    ['0.05', 5],
    ['1,234.56', 123456],
    ['  42.10 ', 4210],
  ])('parses %s to %i cents', (input, expected) => {
    expect(parseMyrToCents(input)).toBe(expected);
  });

  it('rejects invalid input', () => {
    expect(() => parseMyrToCents('abc')).toThrow();
    expect(() => parseMyrToCents('-1')).toThrow();
    expect(() => parseMyrToCents('1.234')).toThrow(); // too many decimals
  });
});

describe('formatCentsAsMyr', () => {
  it.each([
    [1234, 'RM 12.34'],
    [50, 'RM 0.50'],
    [123456, 'RM 1,234.56'],
    [0, 'RM 0.00'],
  ])('formats %i cents as %s', (cents, expected) => {
    expect(formatCentsAsMyr(cents)).toBe(expected);
  });
});

describe('formatCentsCompact', () => {
  it.each([
    [1234, 'RM 12'],
    [49, 'RM 0'],
    [123456, 'RM 1,235'],
  ])('formats %i cents compactly as %s', (cents, expected) => {
    expect(formatCentsCompact(cents)).toBe(expected);
  });
});
```

- [ ] **Step 2: Run test, expect failure**

```bash
cd web && pnpm test
```

Expected: tests fail (module not found).

- [ ] **Step 3: Implement `web/src/lib/money.ts`**

```ts
export function parseMyrToCents(input: string): number {
  const trimmed = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    throw new Error(`Invalid money input: "${input}"`);
  }
  const [whole, frac = ''] = trimmed.split('.');
  const paddedFrac = frac.padEnd(2, '0').slice(0, 2);
  return parseInt(whole, 10) * 100 + parseInt(paddedFrac || '0', 10);
}

const myrFormatter = new Intl.NumberFormat('en-MY', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCentsAsMyr(cents: number): string {
  return `RM ${myrFormatter.format(cents / 100)}`;
}

const compactFormatter = new Intl.NumberFormat('en-MY', {
  maximumFractionDigits: 0,
});

export function formatCentsCompact(cents: number): string {
  return `RM ${compactFormatter.format(Math.round(cents / 100))}`;
}
```

- [ ] **Step 4: Run, expect green**

```bash
pnpm test
```

- [ ] **Step 5: Commit**

```bash
git add web/
git commit -m "feat(money): parse/format helpers + unit tests"
```

---

## Task 21: Transaction Zod schema

**Files:**
- Create: `web/src/lib/transactions/schema.ts`
- Create: `web/tests/unit/transactions-schema.test.ts`

- [ ] **Step 1: Install zod**

```bash
cd web && pnpm add zod
```

- [ ] **Step 2: Write the failing test**

```ts
// web/tests/unit/transactions-schema.test.ts
import { describe, it, expect } from 'vitest';
import { transactionInputSchema } from '@/lib/transactions/schema';

describe('transactionInputSchema', () => {
  const valid = {
    amount: '12.34',
    direction: 'debit' as const,
    account_id: '00000000-0000-0000-0000-000000000001',
    category_id: '00000000-0000-0000-0000-000000000002',
    occurred_at: new Date('2026-05-23T08:00:00Z'),
    description: 'lunch',
    notes: '',
  };

  it('accepts valid input', () => {
    const r = transactionInputSchema.safeParse(valid);
    expect(r.success).toBe(true);
  });

  it('rejects non-positive amounts', () => {
    const r = transactionInputSchema.safeParse({ ...valid, amount: '0' });
    expect(r.success).toBe(false);
  });

  it('rejects malformed amounts', () => {
    const r = transactionInputSchema.safeParse({ ...valid, amount: 'abc' });
    expect(r.success).toBe(false);
  });

  it('requires a category id', () => {
    const r = transactionInputSchema.safeParse({ ...valid, category_id: '' });
    expect(r.success).toBe(false);
  });
});
```

- [ ] **Step 3: Implement `web/src/lib/transactions/schema.ts`**

```ts
import { z } from 'zod';
import { parseMyrToCents } from '@/lib/money';

export const transactionInputSchema = z.object({
  amount: z
    .string()
    .min(1)
    .refine((v) => {
      try {
        return parseMyrToCents(v) > 0;
      } catch {
        return false;
      }
    }, 'Amount must be a positive number with up to 2 decimals'),
  direction: z.enum(['debit', 'credit']),
  account_id: z.string().uuid(),
  category_id: z.string().uuid(),
  occurred_at: z.coerce.date(),
  description: z.string().max(200),
  notes: z.string().max(2000).optional().default(''),
});

export type TransactionInput = z.infer<typeof transactionInputSchema>;
```

- [ ] **Step 4: Run, green**

```bash
pnpm test
```

- [ ] **Step 5: Commit**

```bash
git add web/
git commit -m "feat(transactions): zod input schema + tests"
```

---

## Task 22: Transactions query + server action

**Files:**
- Create: `web/src/lib/transactions/queries.ts`
- Create: `web/src/lib/transactions/actions.ts`

- [ ] **Step 1: Write `web/src/lib/transactions/queries.ts`**

```ts
import { createClient } from '@/lib/supabase/server';

export type TransactionRow = {
  id: string;
  amount_cents: number;
  direction: 'debit' | 'credit';
  occurred_at: string;
  description: string;
  category: { name: string; icon: string | null } | null;
  account: { name: string } | null;
};

export async function listTransactionsForCurrentHousehold(limit = 50): Promise<TransactionRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      id, amount_cents, direction, occurred_at, description,
      category:categories ( name, icon ),
      account:accounts ( name )
    `)
    .order('occurred_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as unknown as TransactionRow[];
}

export async function listAccountsForCurrentHousehold() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('accounts')
    .select('id, name, kind, current_balance_cents')
    .eq('archived', false)
    .order('name');
  if (error) throw error;
  return data ?? [];
}

export async function listCategoriesForCurrentHousehold() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, name_ms, kind, icon')
    .eq('archived', false)
    .order('name');
  if (error) throw error;
  return data ?? [];
}
```

- [ ] **Step 2: Write `web/src/lib/transactions/actions.ts`**

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { transactionInputSchema } from './schema';
import { parseMyrToCents } from '@/lib/money';

export async function createTransactionAction(formData: FormData) {
  const raw = {
    amount: String(formData.get('amount') ?? ''),
    direction: String(formData.get('direction') ?? 'debit'),
    account_id: String(formData.get('account_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    occurred_at: String(formData.get('occurred_at') ?? new Date().toISOString()),
    description: String(formData.get('description') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  };

  const parsed = transactionInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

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

  const { error } = await supabase.from('transactions').insert({
    household_id: account.household_id,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    member_id: user.id,
    amount_cents: parseMyrToCents(parsed.data.amount),
    direction: parsed.data.direction,
    occurred_at: parsed.data.occurred_at.toISOString(),
    description: parsed.data.description,
    notes: parsed.data.notes || null,
  });
  if (error) return { error: error.message };

  revalidatePath('/app/transactions');
  revalidatePath('/app');
  redirect('/app/transactions');
}
```

- [ ] **Step 3: TypeScript check**

```bash
pnpm tsc --noEmit
```

- [ ] **Step 4: Commit**

```bash
git add web/
git commit -m "feat(transactions): list queries + create action"
```

---

## Task 23: Transaction list page

**Files:**
- Create: `web/src/app/(app)/transactions/page.tsx`
- Create: `web/src/components/txn/txn-list.tsx`

- [ ] **Step 1: Write `web/src/components/txn/txn-list.tsx`**

```tsx
import { formatCentsAsMyr } from '@/lib/money';
import type { TransactionRow } from '@/lib/transactions/queries';

export function TxnList({ rows }: { rows: TransactionRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-12">
        <p>No transactions yet.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y">
      {rows.map((r) => {
        const isCredit = r.direction === 'credit';
        return (
          <li key={r.id} className="flex items-center justify-between py-3 px-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xl shrink-0">{r.category?.icon ?? '💸'}</span>
              <div className="min-w-0">
                <p className="font-medium truncate">{r.description || (r.category?.name ?? 'Untitled')}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {r.category?.name} · {r.account?.name} · {new Date(r.occurred_at).toLocaleDateString('en-MY')}
                </p>
              </div>
            </div>
            <span className={isCredit ? 'text-emerald-600 font-medium' : 'font-medium'}>
              {isCredit ? '+' : '−'} {formatCentsAsMyr(r.amount_cents)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
```

- [ ] **Step 2: Write `web/src/app/(app)/transactions/page.tsx`**

```tsx
import Link from 'next/link';
import { listTransactionsForCurrentHousehold } from '@/lib/transactions/queries';
import { TxnList } from '@/components/txn/txn-list';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function TransactionsPage() {
  const rows = await listTransactionsForCurrentHousehold(50);
  return (
    <main className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Transactions</h1>
        <Button asChild>
          <Link href="/app/transactions/new">Add</Link>
        </Button>
      </div>
      <TxnList rows={rows} />
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add web/
git commit -m "feat(transactions): list page"
```

---

## Task 24: Add-transaction page

**Files:**
- Create: `web/src/app/(app)/transactions/new/page.tsx`
- Create: `web/src/components/txn/txn-form.tsx`

- [ ] **Step 1: Write `web/src/components/txn/txn-form.tsx`**

```tsx
'use client';

import { useState, useTransition } from 'react';
import { createTransactionAction } from '@/lib/transactions/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

type Account = { id: string; name: string; kind: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

export function TxnForm({ accounts, categories }: { accounts: Account[]; categories: Category[] }) {
  const [pending, startTransition] = useTransition();
  const [direction, setDirection] = useState<'debit' | 'credit'>('debit');
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState<string>('');

  const filteredCategories = categories.filter((c) =>
    direction === 'credit' ? c.kind === 'income' : c.kind === 'expense',
  );

  return (
    <form
      action={(formData) => {
        formData.set('direction', direction);
        formData.set('account_id', accountId);
        formData.set('category_id', categoryId);
        startTransition(async () => {
          const result = await createTransactionAction(formData);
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
          placeholder="0.00"
          required
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <Label>Account</Label>
        <Select value={accountId} onValueChange={setAccountId}>
          <SelectTrigger><SelectValue placeholder="Choose account" /></SelectTrigger>
          <SelectContent>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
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

      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Input id="description" name="description" placeholder="e.g. lunch at Mydin" />
      </div>

      <input type="hidden" name="occurred_at" value={new Date().toISOString()} />

      <Button type="submit" disabled={pending || !accountId || !categoryId} className="w-full">
        {pending ? 'Saving…' : 'Save transaction'}
      </Button>
    </form>
  );
}
```

- [ ] **Step 2: Write `web/src/app/(app)/transactions/new/page.tsx`**

```tsx
import { listAccountsForCurrentHousehold, listCategoriesForCurrentHousehold } from '@/lib/transactions/queries';
import { TxnForm } from '@/components/txn/txn-form';

export const dynamic = 'force-dynamic';

export default async function NewTransactionPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForCurrentHousehold(),
    listCategoriesForCurrentHousehold(),
  ]);

  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">New transaction</h1>
      <TxnForm accounts={accounts} categories={categories} />
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add web/
git commit -m "feat(transactions): add-transaction page"
```

---

## Task 25: Minimal accounts page (read-only for v0.1)

**Files:**
- Create: `web/src/app/(app)/accounts/page.tsx`

- [ ] **Step 1: Write the page**

```tsx
import { listAccountsForCurrentHousehold } from '@/lib/transactions/queries';
import { formatCentsAsMyr } from '@/lib/money';

export const dynamic = 'force-dynamic';

export default async function AccountsPage() {
  const accounts = await listAccountsForCurrentHousehold();
  return (
    <main className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Accounts</h1>
      {accounts.length === 0 ? (
        <p className="text-muted-foreground">No accounts yet.</p>
      ) : (
        <ul className="divide-y border rounded-md">
          {accounts.map((a) => (
            <li key={a.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium">{a.name}</p>
                <p className="text-xs text-muted-foreground uppercase">{a.kind}</p>
              </div>
              <p className="font-medium">{formatCentsAsMyr(a.current_balance_cents)}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">
        Account management (add / edit / delete) ships in v0.2.
      </p>
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add web/
git commit -m "feat(accounts): minimal read-only list page"
```

---

## Task 26: Minimal settings page with sign-out

**Files:**
- Create: `web/src/app/(app)/settings/page.tsx`
- Create: `web/src/lib/auth/sign-out-action.ts`

- [ ] **Step 1: Write the sign-out action**

```ts
// web/src/lib/auth/sign-out-action.ts
'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/auth/sign-in');
}
```

- [ ] **Step 2: Write the page**

```tsx
// web/src/app/(app)/settings/page.tsx
import { createClient } from '@/lib/supabase/server';
import { signOutAction } from '@/lib/auth/sign-out-action';
import { getCurrentHousehold } from '@/lib/households/queries';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const household = await getCurrentHousehold();

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-md">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="space-y-1">
        <p className="text-xs uppercase text-muted-foreground">Signed in as</p>
        <p>{user?.email}</p>
      </section>

      <section className="space-y-1">
        <p className="text-xs uppercase text-muted-foreground">Household</p>
        <p>{household?.name}</p>
      </section>

      <form action={signOutAction}>
        <Button type="submit" variant="outline">Sign out</Button>
      </form>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add web/
git commit -m "feat(settings): minimal page with sign-out"
```

---

## Task 27: Root redirect

**Files:**
- Modify: `web/src/app/page.tsx`

- [ ] **Step 1: Replace the temporary placeholder with a proper redirect**

```tsx
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export default async function RootPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  redirect(user ? '/app' : '/auth/sign-in');
}
```

- [ ] **Step 2: Commit**

```bash
git add web/
git commit -m "feat(routing): root redirects based on auth state"
```

---

## Task 28: E2E happy path — sign up, create household, log first txn

**Files:**
- Create: `web/tests/e2e/sign-up-and-log-txn.spec.ts`

- [ ] **Step 1: Write the spec**

```ts
// web/tests/e2e/sign-up-and-log-txn.spec.ts
import { test, expect } from '@playwright/test';

// The local Supabase stack sends magic-link emails to Inbucket.
// We hit Inbucket's HTTP API to read the latest message for our user.

const INBUCKET_URL = process.env.INBUCKET_URL ?? 'http://127.0.0.1:54324';

async function fetchLatestMagicLink(email: string): Promise<string> {
  const mailbox = email.split('@')[0];
  // Poll for up to 15 seconds
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${INBUCKET_URL}/api/v1/mailbox/${mailbox}`);
    if (res.ok) {
      const messages = await res.json();
      if (Array.isArray(messages) && messages.length > 0) {
        const latest = messages[messages.length - 1];
        const detail = await fetch(`${INBUCKET_URL}/api/v1/mailbox/${mailbox}/${latest.id}`);
        const body = await detail.json();
        const link = (body.body?.text ?? '').match(/https?:\/\/\S+/)?.[0];
        if (link) return link;
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No magic link delivered for ${email}`);
}

test('new user can sign up, create household, and log a transaction', async ({ page }) => {
  const email = `e2e-${Date.now()}@belanjawan.test`;

  await page.goto('/auth/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: /send magic link/i }).click();
  await expect(page.getByText(/check your email/i)).toBeVisible();

  const link = await fetchLatestMagicLink(email);
  await page.goto(link);

  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByRole('link', { name: /create a household/i }).click();
  await page.getByLabel('Household name').fill('E2E Household');
  await page.getByRole('button', { name: /create household/i }).click();

  await expect(page).toHaveURL(/\/app$/);
  await page.getByRole('link', { name: /add transaction/i }).click();

  await expect(page).toHaveURL(/\/app\/transactions\/new$/);
  await page.getByLabel(/amount/i).fill('12.34');

  // Choose the default Cash account (only one)
  await page.getByRole('combobox').nth(0).click();
  await page.getByRole('option').first().click();

  // Pick the first expense category
  await page.getByRole('combobox').nth(1).click();
  await page.getByRole('option').first().click();

  await page.getByLabel(/description/i).fill('lunch at Mydin');
  await page.getByRole('button', { name: /save transaction/i }).click();

  await expect(page).toHaveURL(/\/app\/transactions$/);
  await expect(page.getByText('lunch at Mydin')).toBeVisible();
  await expect(page.getByText('RM 12.34')).toBeVisible();
});
```

- [ ] **Step 2: Run it**

Ensure `supabase start` is running, then in `web/`:

```bash
pnpm test:e2e
```

Expected: spec passes.

- [ ] **Step 3: Commit**

```bash
git add web/
git commit -m "test(e2e): sign-up → household → first transaction happy path"
```

---

## Task 29: README setup instructions

**Files:**
- Modify: `/Users/marwanbukhori/player1/README.md`

- [ ] **Step 1: Append a "Local development" section to the root README**

Add at the bottom of `README.md`:

```markdown
## Local development

### Prerequisites
- Node ≥ 20
- pnpm ≥ 9 (`npm i -g pnpm`)
- Supabase CLI (`brew install supabase/tap/supabase`)
- Docker running (Supabase CLI uses it for the local stack)

### One-time setup

```bash
# 1. start the local Supabase stack (Postgres + Auth + Inbucket on Docker)
supabase start

# 2. install web dependencies
cd web && pnpm install

# 3. copy env template and fill in values from `supabase start` output
cp .env.example .env.local
```

### Day-to-day

```bash
# start local Supabase (if not already running)
supabase start

# run the dev server
cd web && pnpm dev

# in another terminal: run tests
pnpm test                 # unit
pnpm test:integration     # integration (RLS) — requires supabase running
pnpm test:e2e             # end-to-end — requires supabase + dev server
```

### Inbucket (local magic-link inbox)
Magic-link emails are captured at `http://127.0.0.1:54324` (or whatever URL `supabase start` prints).
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: local development setup instructions"
```

---

## Done — what you should have

After all 29 tasks complete:

- A working Next.js app at `localhost:3000` with shadcn/ui styling.
- A local Supabase stack with four migrations applied: identity tables, identity RLS, money tables, money RLS + balance trigger + seed data.
- Auth via email + magic link (Inbucket for local mail).
- Onboarding: create or join household via invite token. Default "Cash" account auto-created on household creation.
- An app shell with mobile bottom nav + desktop sidebar.
- Add a transaction → see it in the list. Account balance updates via DB trigger.
- One E2E spec proving the happy path end-to-end.
- Two integration test files proving RLS isolation for identity and money tables.
- Unit tests for money parsing and the transaction schema.
- A README with local development instructions.

This is a complete v0.1 foundation. v0.2 (receipts + Tesseract OCR + budgets + recurring) gets its own plan, written after v0.1 is verified and merged.

---

## Self-review

**Spec coverage** — every v0.1 requirement from the spec maps to a task:

| Spec requirement | Task |
|---|---|
| Auth (email + magic link) | Tasks 11, 12 |
| Households with role-based members | Tasks 8, 9, 14, 15 |
| RLS isolation per household | Tasks 9, 18; tested in 10, 19 |
| Accounts + balance maintained | Tasks 17, 18 (trigger), 25 (read) |
| Categories (with EN + BM names + zakat treatment) | Tasks 17, 18 (seed) |
| Transactions (manual entry) | Tasks 17, 22, 24 |
| Money as `bigint` cents | Tasks 17, 20 (helper), 21 (schema) |
| Mobile-first + desktop layouts | Task 16 |
| Vitest unit + integration, Playwright E2E | Tasks 4, 5, 10, 19, 28 |
| Local Supabase setup instructions | Tasks 3, 29 |

**Placeholder scan** — searched for "TBD", "TODO", "implement later", "fill in", "appropriate", "as needed". None present. Each step contains either runnable code, exact commands, or specific instructions.

**Type consistency** — `TransactionRow`, `TransactionInput`, `createTransactionAction`, `joinHouseholdAction`, `createHouseholdAction`, `getCurrentHousehold`, `listTransactionsForCurrentHousehold`, `listAccountsForCurrentHousehold`, `listCategoriesForCurrentHousehold`, `parseMyrToCents`, `formatCentsAsMyr` — referenced consistently across tasks where they appear. Column names (`amount_cents`, `direction`, `occurred_at`, `member_id`, `household_id`) are used identically in SQL migrations, queries, and tests.

**Out-of-scope items** — receipts, budgets, recurring, tax dashboard, zakat, Chip subscriptions, gating, monthly snapshots, marketing pages, observability, language toggle — none of these have tasks. By design; each will be a separate plan after v0.1 ships.
