import Link from 'next/link';
import { PageHeader } from '@/components/shell/page-header';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

type QA = { q: string; a: React.ReactNode };
type Group = { id: string; title: string; subtitle?: string; items: QA[] };

const groups: Group[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    subtitle: 'Your first few minutes with Belanjawan.',
    items: [
      {
        q: 'What is Belanjawan, exactly?',
        a: (
          <>
            A personal-finance app for Malaysian households. Track every spend and income,
            store receipts, manage budgets and recurring bills, and get LHDN tax-relief and
            zakat reports (the last two land in v0.3).
          </>
        ),
      },
      {
        q: 'How do I set up my account?',
        a: (
          <>
            Sign up with email + password, name your household, then the onboarding wizard
            walks you through adding (1) your salary and (2) recurring monthly commitments
            like rent and subscriptions. Both steps are optional — you can skip and add later
            under <Link href="/app/recurring" className="underline">Recurring</Link>.
          </>
        ),
      },
      {
        q: 'I already finished onboarding — can I run it again?',
        a: (
          <>
            Yes. <Link href="/app/settings" className="underline">Settings</Link> → Setup —
            two tiles let you re-enter the salary or commitments step. Anything you add layers
            on top of what is already there.
          </>
        ),
      },
      {
        q: "I don't have a regular salary. What should I do?",
        a: (
          <>
            Skip step 1. Add income as one-off transactions whenever it lands, or create a
            recurring rule with cadence &ldquo;Weekly&rdquo; or any other interval that matches your real
            pattern.
          </>
        ),
      },
    ],
  },
  {
    id: 'transactions',
    title: 'Transactions',
    items: [
      {
        q: 'How do I add a transaction?',
        a: (
          <>
            Four ways: (1) tap the bronze + tile on the dashboard, (2) the &ldquo;Add transaction&rdquo;
            link in Quick actions, (3) the Add button on the{' '}
            <Link href="/app/transactions" className="underline">Transactions</Link> page, or
            (4) snap a receipt and confirm — that creates a transaction linked to the receipt.
          </>
        ),
      },
      {
        q: "Can I edit a transaction after I've saved it?",
        a: (
          <>
            Yes. Open Transactions, tap any row, change anything (amount, category, date,
            account, description), save. Account balances update automatically via a DB trigger.
          </>
        ),
      },
      {
        q: 'How do I delete a transaction?',
        a: (
          <>
            Open the transaction row from the Transactions list and delete from the edit page.
            Removing it also reverses its impact on your account balance.
          </>
        ),
      },
      {
        q: "What's the difference between Income and Expense?",
        a: (
          <>
            Income (credit) adds to your account balance. Expense (debit) subtracts from it.
            Toggle between the two with the segmented control at the top of the transaction form.
          </>
        ),
      },
    ],
  },
  {
    id: 'receipts',
    title: 'Receipts & OCR',
    items: [
      {
        q: 'How does receipt scanning work?',
        a: (
          <>
            Tap the bronze camera FAB at the bottom (or &ldquo;Snap receipt&rdquo; in Quick actions).
            Take a photo or pick from your gallery. Tesseract.js runs OCR locally in your
            browser — your photo never leaves the device for OCR. You confirm the merchant,
            amount, date, category, then save.
          </>
        ),
      },
      {
        q: 'Why is OCR sometimes wrong?',
        a: (
          <>
            Tesseract is a free, offline OCR engine. Malaysian thermal receipts in mixed
            English/BM are hard. We pre-fill the fields and you confirm. A higher-accuracy
            LLM-vision option is on the roadmap (v1.2, paid tier).
          </>
        ),
      },
      {
        q: 'Where are my receipt images stored?',
        a: (
          <>
            In a private Supabase Storage bucket. Only members of your household can read them,
            enforced by RLS at the storage layer.
          </>
        ),
      },
      {
        q: 'Can I save a receipt without creating a transaction?',
        a: (
          <>
            Not yet — the current flow always creates a linked transaction on confirmation.
            Orphan receipts (saved but no transaction) appear in the Receipts inbox; the
            &ldquo;promote orphan to transaction&rdquo; flow is a v0.2.1 item.
          </>
        ),
      },
    ],
  },
  {
    id: 'recurring',
    title: 'Recurring transactions',
    items: [
      {
        q: 'What counts as "recurring"?',
        a: (
          <>
            Anything that repeats on a schedule: salary, rent, Netflix, insurance, car loan,
            internet, gym, Spotify. You set the amount, cadence, and first run date — the app
            materialises an actual transaction on that date and bumps the next run.
          </>
        ),
      },
      {
        q: 'I cancelled my Netflix. Now what?',
        a: (
          <>
            Open <Link href="/app/recurring" className="underline">Recurring</Link>, tap the
            Netflix rule, hit &ldquo;Pause rule&rdquo;. No more transactions are created. Resume anytime
            if you re-subscribe, or delete to remove it permanently.
          </>
        ),
      },
      {
        q: 'My rent went up. Where do I change it?',
        a: (
          <>
            Recurring → tap the rent rule → change the amount → save. Future materialised
            transactions use the new amount; past ones are not retroactively changed.
          </>
        ),
      },
      {
        q: 'When does the next instance actually get created?',
        a: (
          <>
            A pg_cron job runs nightly at 02:00 UTC (10:00 MYT) and creates transactions for
            any active rules whose next_run_at has passed. So a Netflix charge due May 23 shows
            up by the morning of May 24.
          </>
        ),
      },
    ],
  },
  {
    id: 'budgets',
    title: 'Budgets',
    items: [
      {
        q: 'How do budgets work?',
        a: (
          <>
            A budget is a target spend per category per period (monthly or yearly). The
            dashboard shows your top 3 budgets vs actual spending. Open Budgets for the full
            list with progress bars.
          </>
        ),
      },
      {
        q: 'What happens when I exceed a budget?',
        a: (
          <>
            The progress bar turns red (currently) and the percentage tips over 100%. We do not
            block spending or send a notification yet — that is a planned feature.
          </>
        ),
      },
      {
        q: 'Do budgets reset each month?',
        a: (
          <>
            Period-by-period. A monthly budget is evaluated against the calendar month of the
            current date. There is no &ldquo;rollover unused budget into next month&rdquo; — that is
            deferred to a later version.
          </>
        ),
      },
      {
        q: 'Can I have a budget per family member?',
        a: (
          <>
            Yes. When creating a budget, set the Member field to a specific household member.
            Leave it blank for a household-wide budget. Same with Category — set one for
            category-specific, leave blank for total spend.
          </>
        ),
      },
    ],
  },
  {
    id: 'cashflow',
    title: 'Cashflow & predictions',
    items: [
      {
        q: 'How is "Cashflow this month" calculated?',
        a: (
          <>
            Sum of all income transactions in the current calendar month, minus sum of all
            expense transactions. The big green/red number on the dashboard.
          </>
        ),
      },
      {
        q: 'What is "Savings rate"?',
        a: (
          <>
            (Income − Expenses) ÷ Income, expressed as a percentage. If you earn RM 5,000 and
            spend RM 4,000, you are saving 20%. Shown only if you had income this month.
          </>
        ),
      },
      {
        q: 'Does the dashboard predict future spending?',
        a: (
          <>
            Implicitly, via recurring rules — bills you have set up automatically materialise
            into the current/future months and show up in cashflow. The 6-month chart on the
            Insights section gives you a backward-looking view of income vs expense trends.
          </>
        ),
      },
    ],
  },
  {
    id: 'household',
    title: 'Households & sharing',
    items: [
      {
        q: "What's a household?",
        a: (
          <>
            The top-level container for your data. Multiple people can be members of the same
            household and see all its transactions, budgets, recurring rules, and receipts.
            Each member has a role (owner, adult, or viewer).
          </>
        ),
      },
      {
        q: 'Can my spouse share my household?',
        a: (
          <>
            Yes. As the household owner, generate an invite link from settings (UI for this is
            forthcoming) and your spouse signs up using that link. They join your household
            with adult role by default.
          </>
        ),
      },
      {
        q: 'Can I be in more than one household?',
        a: (
          <>
            Database-wise yes — household_members is many-to-many. The household switcher UI is
            on the roadmap (v0.2.x). For now, treat your single household as your home base.
          </>
        ),
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy & data',
    items: [
      {
        q: 'Where is my data stored?',
        a: (
          <>
            On your local Supabase Postgres (dev) or a hosted Supabase project (production).
            Receipt images go to private Supabase Storage. All household data is gated by RLS
            policies — no other household can see yours.
          </>
        ),
      },
      {
        q: 'Who can see my data?',
        a: (
          <>
            Members of your household, period. The app uses Postgres RLS policies on every
            query, so even a buggy frontend cannot leak data across households.
          </>
        ),
      },
      {
        q: 'How do I export my data?',
        a: (
          <>
            CSV export is on the roadmap (v1.1, planned as a Pro-tier feature). For now you can
            read raw data from the Supabase Studio if you are running locally.
          </>
        ),
      },
      {
        q: 'How do I delete my account?',
        a: (
          <>
            Not implemented in the UI yet. For dev/local, you can delete the user from Supabase
            Studio. Production self-serve account deletion is a launch-blocker we will ship
            before going public.
          </>
        ),
      },
    ],
  },
  {
    id: 'tax-zakat',
    title: 'Tax & Zakat (coming soon)',
    items: [
      {
        q: 'Will this help with LHDN tax filing?',
        a: (
          <>
            Yes — that is the v0.3 feature. We will track ~15 individual reliefs (lifestyle,
            medical, education, etc.), show running totals vs caps, and export a CSV summary
            you can attach to e-Filing.
          </>
        ),
      },
      {
        q: 'Does it calculate zakat?',
        a: (
          <>
            Also v0.3. Zakat on income and savings, with state-specific nisab (default
            PPZ-MAIWP for federal territories). Opt-in per household.
          </>
        ),
      },
      {
        q: 'What about freelancer / sole-proprietor tax?',
        a: (
          <>
            Form B-style deductions are v2 (Business tier). Salaried users (Form BE) are the
            v0.3 priority.
          </>
        ),
      },
    ],
  },
  {
    id: 'technical',
    title: 'Technical',
    items: [
      {
        q: 'Does this work offline?',
        a: (
          <>
            Not currently. Both the UI and Supabase queries need a network. Offline-first is a
            nice-to-have but not on the near roadmap.
          </>
        ),
      },
      {
        q: 'Can I install this on my phone like an app?',
        a: (
          <>
            Yes — it is a PWA. On iOS Safari: Share → Add to Home Screen. On Android Chrome:
            the &ldquo;Install app&rdquo; prompt should appear. The bottom nav and FAB are designed for
            phone-first use.
          </>
        ),
      },
      {
        q: 'Which themes are available?',
        a: (
          <>
            Three: Light (default), Dark, and Bronze (warm graphite + platinum bronze accent).
            Plus System to follow your OS preference. Switch in the user menu (sidebar bottom
            on desktop, More tab → Theme on mobile).
          </>
        ),
      },
    ],
  },
];

export const dynamic = 'force-dynamic';

export default function FAQPage() {
  return (
    <main>
      <PageHeader title="Help & FAQ." />

      <div className="px-6 md:px-10 py-6 md:py-12 max-w-3xl space-y-10 md:space-y-14">
        <p className="text-base text-muted-foreground max-w-2xl">
          Everything you might want to know about using Belanjawan. If something is unclear or
          missing, just ask — we will add it.
        </p>

        {groups.map((g) => (
          <section key={g.id}>
            <header className="mb-4">
              <h2 className="text-xl md:text-2xl font-semibold tracking-tight">{g.title}</h2>
              {g.subtitle && (
                <p className="mt-1 text-sm text-muted-foreground">{g.subtitle}</p>
              )}
            </header>

            <div className="rounded-3xl bg-surface-soft px-4 md:px-6">
              <Accordion type="multiple" className="divide-y divide-foreground/[0.06]">
                {g.items.map((item, i) => (
                  <AccordionItem
                    key={`${g.id}-${i}`}
                    value={`${g.id}-${i}`}
                    className="border-none"
                  >
                    <AccordionTrigger className="text-left text-[15px] font-medium hover:no-underline py-4">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="pb-4 pr-4 text-sm text-muted-foreground leading-relaxed">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
