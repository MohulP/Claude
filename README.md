# BankView — Read-Only Bank Account Dashboard

A secure, read-only personal finance dashboard. Connects to a single bank
via Plaid, displays balances and transactions, and runs a daily "agent"
that emails an anomaly summary. The platform never has write or
transaction-initiation access to any linked account.

## Tech stack

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS, shadcn/ui-style primitives, Lucide icons, Framer Motion
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** NextAuth (Auth.js) with mandatory TOTP-based MFA
- **Bank data:** Plaid (read-only `transactions` product)
- **Rate limiting:** Upstash Redis (`@upstash/ratelimit`)
- **Agentic email workflow:** Upstash Workflow (QStash) + Resend

## Project structure

```
prisma/
  schema.prisma            # User, PlaidItem, BankAccount, Transaction, InsightEmailLog, etc.
src/
  env.ts                    # Zod-validated environment variables
  middleware.ts             # Auth-gates /dashboard, /api/plaid, /api/insights
  lib/
    auth.ts                 # NextAuth config (credentials + mandatory TOTP MFA)
    encryption.ts           # AES-256-GCM helpers for encrypting Plaid tokens/MFA secrets
    plaid.ts                # Plaid SDK client (read-only products only)
    plaid-sync.ts           # Syncs accounts/transactions from Plaid into Postgres
    insights.ts             # Anomaly-detection heuristics (low balance, high spend, etc.)
    rate-limit.ts           # Upstash sliding-window rate limiters
    prisma.ts               # Prisma client singleton
    utils.ts                # Formatting helpers, `cn` class merge util
  emails/
    daily-insights-email.ts # Inline-styled HTML/text email renderer
  app/
    layout.tsx, page.tsx
    login/page.tsx                       # Email + password + TOTP login form
    dashboard/
      layout.tsx                         # Sidebar shell, auth guard
      page.tsx                           # Overview: metrics ribbon + balance chart + transactions
      accounts/page.tsx
      transactions/page.tsx
      insights/page.tsx
      settings/page.tsx
    api/
      auth/[...nextauth]/route.ts
      plaid/
        create-link-token/route.ts       # Bank Connection API: starts Plaid Link (read-only)
        exchange-token/route.ts          # Exchanges public_token, encrypts + stores access_token
        accounts/route.ts                # Returns balances (re-synced from Plaid)
        transactions/route.ts            # Returns transactions (searchable/filterable)
      insights/summary/route.ts          # On-demand anomaly summary for the dashboard
      cron/daily-insights/route.ts       # Agentic workflow: sync -> analyze -> email
      user/settings/route.ts
  components/
    ui/                                   # Button, Card, Input, Table, Badge, Skeleton
    dashboard/                            # Sidebar, MetricsRibbon, BalanceChart, TransactionsTable,
                                          # ConnectBankButton, loading skeletons
    providers/session-provider.tsx
```

## Security architecture

- **Read-only by design.** Only the Plaid `transactions` product is
  requested (`src/lib/plaid.ts`); `auth`, `transfer`, and
  `payment_initiation` are never used. No API route can move money.
- **Encryption at rest.** Plaid access tokens and TOTP MFA secrets are
  encrypted with AES-256-GCM (`src/lib/encryption.ts`) before being
  written to Postgres. Ciphertext, IV, and auth tag are stored separately;
  decryption fails loudly if any value is tampered with.
- **Mandatory MFA.** `src/lib/auth.ts` rejects sign-in unless the account
  has a verified TOTP secret — MFA is not optional.
- **Strict env validation.** `src/env.ts` parses `process.env` through a
  Zod schema at boot; the app refuses to start if any secret is missing
  or malformed (e.g. wrong-length encryption key).
- **Rate limiting.** `src/lib/rate-limit.ts` applies sliding-window
  limits via Upstash Redis: a strict 5 req/min limit on
  auth-sensitive routes (token exchange) and 30 req/min on general
  read APIs, returning `429` with `Retry-After`.
- **Secure headers.** `next.config.js` sets CSP, `X-Frame-Options: DENY`,
  HSTS, `X-Content-Type-Options`, `Referrer-Policy`, and a locked-down
  `Permissions-Policy` on every response.
- **No PII in emails.** `src/emails/daily-insights-email.ts` only ever
  includes masked account identifiers (`****1234`) and aggregate figures —
  never full account numbers.

## Agentic daily insights workflow

`src/app/api/cron/daily-insights/route.ts` is served via
`@upstash/workflow`. On a schedule (configure in the Upstash Console or
QStash schedule API to call this endpoint, e.g. daily at 7am), it:

1. Loads users with `dailyInsightsEnabled = true` and at least one active
   bank connection.
2. For each user (as an independent, retryable workflow step):
   - Refreshes balances and transactions from Plaid
     (`syncAccountsForItem`, `syncTransactionsForItem`).
   - Runs `generateUserInsights`, a deterministic heuristic engine that
     flags low balances, elevated spending, recurring subscription
     charges, and unusually large transactions.
   - Sends a styled HTML/text email via Resend and logs the summary to
     `InsightEmailLog`.

## Getting started

```bash
cp .env.example .env   # fill in all values — the app will not boot otherwise
npm install
npx prisma migrate dev
npm run dev
```

Required external services: PostgreSQL, a Plaid developer account,
an Upstash Redis database (rate limiting) and QStash schedule (insights
agent), and a Resend account (email delivery).
