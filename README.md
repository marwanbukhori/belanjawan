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
