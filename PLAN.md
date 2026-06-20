# Net Worth Dashboard — Build Plan

**Status legend**: `[ ]` not started · `[→]` in progress · `[✓]` done · `[!]` blocked

---

## Prototype analysis

The `4b4f3a6d-Net_Worth_Dashboard_standalone.html` shows:

- Dark green brand (`#1F5C45`) with cream/gold accents (`#F4F1EA`, `#C29A45`)
- Left sidebar: category navigation (Cash & Savings, Investments, Retirement, Equity Comp, Overseas, Liabilities)
- Hero card: total net worth in USD with period comparison
- Donut chart: category breakdown
- Account rows: institution name, account type, current balance (USD), delta
- "Bank-level encryption · read-only" badge visible in footer
- Overseas category = Indian accounts (HDFC, SBI, ICICI etc.)

---

## Existing foundation (do NOT rebuild)

| What | Status | Notes |
|------|--------|-------|
| Next.js 14 + TypeScript | ✓ | App Router, `src/` layout |
| Prisma + PostgreSQL | ✓ | Schema at `prisma/schema.prisma` |
| AES-256-GCM token encryption | ✓ | `src/lib/encryption.ts` |
| NextAuth v4 + TOTP MFA | ✓ | `src/lib/auth.ts` |
| Upstash Redis rate limiting | ✓ | `src/lib/rate-limit.ts` |
| Plaid US accounts (Transactions) | ✓ | `src/lib/plaid.ts` |
| Recharts | ✓ | Installed, used in `BalanceChart` |
| Framer Motion | ✓ | Installed |
| Resend (email) | ✓ | Daily insight emails |

---

## Tech stack decisions & trade-offs

### India account aggregation: **Setu AA** (RBI Account Aggregator)

| Option | Pro | Con | Decision |
|--------|-----|-----|----------|
| Setu AA | Developer-friendly sandbox, API-first, ₹2-5/consent, covers all RBI-registered FIPs | Smaller institutional reach vs Perfios | **CHOSEN** |
| Perfios | Broadest India bank coverage, enterprise contracts | Complex onboarding, 2-4 week approval | Upgrade path if needed |
| FinVu AA | Good consumer UI | Weaker developer API | Skip |
| Direct bank APIs | Free | Each bank is different, 6-12 months/bank | Not viable |

Setu AA covers: bank accounts (savings/current/FD), mutual funds (via MF Central), NPS, insurance.

### Currency conversion: **ExchangeRate-API + Redis cache**

Free tier = 1,500 requests/month. Cache INR→USD in Redis with 1-hour TTL.
At 1 refresh/hour per user, free tier supports 2,000 user-hours/month before needing paid plan ($12/month for hourly rates).

### US accounts: keep **Plaid** as-is

SOC 2 Type II compliant, 12,000+ institutions, handles all credential management. Never touches raw credentials on our side.

### Equity Compensation: **manual entry for MVP**

- Carta API requires enterprise contract (3-6 week onboarding)
- Fidelity/Schwab RSU accounts are reachable via Plaid (existing flow)
- Manual entry + Plaid covers 90% of the use case at launch
- Add Carta integration in v2

### Hosting path

| Phase | Stack | Rationale |
|-------|-------|-----------|
| MVP (now) | Vercel + Supabase + Upstash | Fast, zero-ops, DX optimized |
| SOC 2 prep (month 3-4) | AWS ECS + RDS (encrypted) + ElastiCache + KMS | Required for SOC 2 Type II; AWS has their own SOC 2 attestation |

### Key management upgrade (Day 14)

Current: single `ENCRYPTION_KEY` env var — fine for dev but single point of failure.
Target: AWS KMS wraps the data key (envelope encryption). KMS has full audit trail of every decrypt call, which is evidence for SOC 2 CC6.

---

## What we store vs what we don't

| Data | Store? | Where |
|------|--------|-------|
| Bank credentials (username/password) | **NEVER** | Aggregator holds these |
| Plaid access token | Encrypted (AES-256-GCM) | `PlaidItem` table |
| Setu AA consent handle | Encrypted (AES-256-GCM) | `OverseasItem` table |
| Account numbers | **NEVER** | Only last-4-mask for display |
| Account balances (snapshot) | Yes (cents) | `BankAccount`, `OverseasAccount` |
| Transactions | Yes (US only, cached) | `Transaction` table |
| FX rates | Yes (1h cache) | Redis + `FxSnapshot` table |
| Net worth history | Yes (daily snapshot) | `NetWorthSnapshot` table |
| PII in logs | **NEVER** | Scrubbed before logging |

---

## Security requirements (non-negotiable)

- [ ] TLS 1.3 on all endpoints (enforced by Vercel/AWS)
- [✓] AES-256-GCM for tokens at rest
- [✓] HttpOnly + Secure + SameSite=Strict cookies (NextAuth default)
- [✓] TOTP MFA on all accounts
- [ ] Content Security Policy headers
- [ ] HSTS with preload
- [✓] Upstash rate limiting on all auth + API routes
- [ ] Audit log: every data read is logged with userId + timestamp + IP
- [ ] No account numbers stored — display mask only
- [ ] AWS KMS envelope encryption (SOC 2 upgrade)
- [ ] SOC 2 Type II control mapping document
- [ ] Privacy policy page
- [ ] Data deletion endpoint (right-to-erasure)

---

## Day-by-day implementation plan

> Each day = one focused session. Designed to fit within weekly token budget.
> After any interruption, read this file to find the last `[✓]` day and resume from the next `[ ]` day.

---

### Day 1 — Plan + Schema design `[✓]`

**Goal**: Written plan committed to repo. Prisma schema extended.

- [✓] Analyze prototype HTML
- [✓] Decide tech stack with trade-offs
- [✓] Write this PLAN.md
- [✓] Extend Prisma schema:
  - `OverseasItem` (Setu AA consent, encrypted handle)
  - `OverseasAccount` (Indian accounts, balance in INR-cents + USD-cents)
  - `FxSnapshot` (daily/hourly INR→USD rate)
  - `NetWorthSnapshot` (daily total per category)
  - `AuditLog` (every data read event)
  - `ManualAsset` (equity comp, property — manual entry)
- [✓] Push schema migration to branch

**Checkpoint**: `prisma/schema.prisma` contains all new models. `prisma migrate dev` runs clean.

---

### Day 2 — Setu AA backend integration

**Goal**: Backend can initiate AA consent flow and receive + decrypt financial data.

- [ ] Add `SETU_AA_CLIENT_ID`, `SETU_AA_CLIENT_SECRET`, `SETU_AA_BASE_URL` to `src/env.ts`
- [ ] Create `src/lib/setu-aa.ts` — Setu AA client (consent create, status, data fetch)
- [ ] Create `src/app/api/overseas/link/route.ts` — initiate consent flow
- [ ] Create `src/app/api/overseas/callback/route.ts` — handle redirect after user consent
- [ ] Create `src/app/api/overseas/webhook/route.ts` — receive async data notifications
- [ ] Encrypt Setu handle with same AES-256-GCM pattern as Plaid tokens
- [ ] Create `src/lib/overseas-sync.ts` — fetch + store account data

**Checkpoint**: POST `/api/overseas/link` returns a consent redirect URL. Webhook receives and stores data.

---

### Day 3 — Setu AA frontend flow

**Goal**: User can link Indian bank accounts through UI.

- [ ] Create `src/components/dashboard/connect-overseas-button.tsx`
- [ ] Consent redirect page at `src/app/overseas-callback/page.tsx`
- [ ] India account list in dashboard (read from `OverseasAccount`)
- [ ] Loading / error states

**Checkpoint**: End-to-end: click "Link India account" → Setu consent → callback → accounts appear.

---

### Day 4 — Currency conversion service

**Goal**: All Indian account balances displayed in USD.

- [ ] Create `src/lib/fx.ts` — ExchangeRate-API client + Redis cache (1h TTL)
- [ ] Add `FxSnapshot` persistence (daily log for audit/history)
- [ ] Create `src/app/api/fx/rates/route.ts` — internal rates endpoint
- [ ] Update `OverseasAccount` sync to store both INR-cents and USD-cents
- [ ] Add USD display to all overseas account components

**Checkpoint**: `/api/fx/rates` returns current INR→USD. Overseas balances show in USD with "≈ $X.XX (₹Y)" tooltip.

---

### Day 5 — Net worth calculation engine

**Goal**: Single source of truth for total net worth across all account types.

- [ ] Create `src/lib/net-worth.ts`:
  - Aggregate Plaid accounts by category (cash, invest, retire, debt)
  - Aggregate OverseasAccounts (all → USD)
  - Aggregate ManualAssets (equity comp, property)
  - Return structured `NetWorthBreakdown` type
- [ ] Create `src/app/api/net-worth/snapshot/route.ts` — current breakdown
- [ ] Create `src/app/api/net-worth/history/route.ts` — daily snapshots for chart
- [ ] Cron / background job: save daily `NetWorthSnapshot` at midnight UTC

**Checkpoint**: `/api/net-worth/snapshot` returns `{ totalUsdCents, categories: [...], asOf }`.

---

### Day 6 — New dashboard layout shell

**Goal**: Prototype UI shell — dark green sidebar, main content area.

- [ ] Create new theme tokens in `tailwind.config.ts` matching prototype colors
- [ ] Rebuild `src/app/dashboard/layout.tsx` — sidebar + main area
- [ ] Sidebar: logo, category nav links with colored dots
- [ ] Header: user menu, last-synced timestamp, refresh button
- [ ] Footer: "Bank-level encryption · read-only" badge
- [ ] Preserve existing routes (`/dashboard/accounts`, `/dashboard/transactions`, etc.)

**Checkpoint**: Dashboard loads with dark green sidebar. Category links navigate correctly.

---

### Day 7 — Net worth hero card + donut chart

**Goal**: Top of dashboard shows total net worth with chart.

- [ ] Create `src/components/dashboard/net-worth-hero.tsx`:
  - Total in USD (large type)
  - Period selector: 1D | 1W | 1M | 3M | 1Y
  - Delta vs previous period (green/red)
- [ ] Create `src/components/dashboard/category-donut.tsx` (Recharts PieChart):
  - Segments: Cash, Investments, Retirement, Equity, Overseas, Liabilities
  - Colors matching prototype
  - Hover tooltip with USD amount + % of total
- [ ] Wire to `/api/net-worth/snapshot` + `/api/net-worth/history`

**Checkpoint**: Hero card shows live total. Donut chart renders with correct categories.

---

### Day 8 — US account category panels

**Goal**: Cash & Savings, Investments, Retirement panels with account rows.

- [ ] Create `src/components/dashboard/account-category-panel.tsx` — reusable panel
- [ ] Account row: institution logo (initials fallback), name, subtype, balance, delta
- [ ] Create panels: `CashSavingsPanel`, `InvestmentsPanel`, `RetirementPanel`
- [ ] Wire each to filtered `/api/plaid/accounts?category=cash|invest|retire`
- [ ] Update accounts API to classify by Plaid `type` + `subtype`

**Checkpoint**: Three panels render correct accounts from Plaid with USD balances.

---

### Day 9 — Overseas, Equity & Liabilities panels

**Goal**: India accounts, manual assets, and debt panels.

- [ ] `OverseasPanel` — India accounts from Setu AA, INR + USD display
- [ ] `EquityCompPanel` — ManualAssets of type `equity`, manual entry form
- [ ] `LiabilitiesPanel` — credit cards + loans from Plaid (negative balances)
- [ ] Manual asset form: name, ticker/description, current value in USD, last-updated

**Checkpoint**: All six category panels render. Manual equity entry saves and appears.

---

### Day 10 — Polish & interactions

**Goal**: Match prototype visual quality; smooth UX.

- [ ] Framer Motion: panel expand/collapse animations
- [ ] Skeleton loaders for each panel (matches real layout)
- [ ] Empty states: "No accounts linked — connect your first account"
- [ ] Error boundary: graceful degradation if one aggregator fails
- [ ] Mobile responsive: stacked layout below 768px
- [ ] Refresh flow: optimistic UI update after manual sync

**Checkpoint**: All panels animate in. Loading and error states render correctly.

---

### Day 11 — Security headers + CSP

**Goal**: A+ on securityheaders.com scan.

- [ ] Add `next.config.js` security headers:
  - `Content-Security-Policy` (strict, nonce-based for scripts)
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- [ ] Audit all `fetch()` calls — add `credentials: 'same-origin'` everywhere
- [ ] Verify CSRF protection on all mutating routes (NextAuth handles auth routes; add manual CSRF token for API mutations)
- [ ] Review Setu AA webhook: verify HMAC signature on every incoming webhook

**Checkpoint**: `next.config.js` headers section complete. No CSP violations in browser console.

---

### Day 12 — Audit logging

**Goal**: Every data read leaves a tamper-evident trail.

- [ ] Create `src/lib/audit.ts` — `logAccess(userId, resource, action, metadata)` function
- [ ] Add audit log calls to every API route that returns financial data
- [ ] `AuditLog` model: userId, resource, action, ipHash (hash not raw IP), userAgent, timestamp
- [ ] Admin-only route: `src/app/api/admin/audit-log/route.ts`
- [ ] Retention policy: hard-delete audit logs older than 7 years (SOC 2 requirement)
- [ ] Ensure audit log is append-only (no UPDATE, no DELETE via app layer)

**Checkpoint**: Every `/api/plaid/*` and `/api/overseas/*` call creates an `AuditLog` row. Verified in DB.

---

### Day 13 — Privacy controls + compliance UI

**Goal**: Users can see and delete their data. Legal pages exist.

- [ ] `src/app/privacy/page.tsx` — privacy policy (plain English + legal)
- [ ] `src/app/dashboard/settings/privacy/page.tsx`:
  - What we store (account list with toggle visibility)
  - "Delete all my data" button → `DELETE /api/user/data`
  - "Revoke all bank connections" button
  - Download your data (JSON export)
- [ ] `DELETE /api/user/data` — cascade delete all accounts, tokens, transactions, overseas data; keep only audit log
- [ ] Update dashboard footer: link to privacy policy + data controls
- [ ] Read-only assurance tooltip: explains aggregator model, no credential storage

**Checkpoint**: User can delete all their data. Privacy policy page renders. Footer links work.

---

### Day 14 — SOC 2 foundation + KMS upgrade

**Goal**: Architecture ready for SOC 2 Type II audit engagement.

- [ ] Create `docs/soc2-controls.md` — control mapping (CC6, CC7, CC8, Availability, Confidentiality)
- [ ] Upgrade encryption: wrap AES-256-GCM key with AWS KMS (envelope encryption)
  - New `src/lib/kms.ts` — generateDataKey, encrypt, decrypt via AWS SDK
  - Migrate existing `encryption.ts` to use KMS-wrapped keys
  - KMS key policy: only app IAM role can use key; CloudTrail logs every call
- [ ] Enable AWS CloudTrail on production account (all API calls)
- [ ] Create incident response runbook (`docs/incident-response.md`)
- [ ] Dependency audit: `npm audit` + pin all critical deps
- [ ] Create `docs/vendor-security.md` — Plaid, Setu AA, Vercel/AWS SOC 2 attestation links

**Checkpoint**: KMS integration works locally with mocked KMS. `docs/soc2-controls.md` has all five trust service criteria mapped.

---

### Day 15 — Testing

**Goal**: Core security paths are tested.

- [ ] Unit tests (`src/__tests__/`):
  - `encryption.ts` — encrypt/decrypt round-trip
  - `fx.ts` — currency conversion with mocked API
  - `net-worth.ts` — aggregation logic
  - `audit.ts` — log creation
- [ ] Integration tests:
  - Plaid link flow (Plaid sandbox)
  - Auth flow: signup → MFA setup → login → MFA verify
  - Rate limiting: 6th request in window returns 429
- [ ] Security checklist:
  - All `/api/*` routes require authenticated session
  - No financial data in error messages
  - Webhook HMAC verification
  - No secrets in client bundle (`NEXT_PUBLIC_` audit)

**Checkpoint**: `npm test` passes. Security checklist items verified manually.

---

### Day 16 — Deployment + monitoring

**Goal**: Production-ready deployment with alerting.

- [ ] Environment variable checklist (all required vars documented in `.env.example`)
- [ ] Vercel production deploy with env vars set
- [ ] Supabase production DB: connection pooling (PgBouncer), point-in-time recovery enabled
- [ ] Upstash Redis: TLS enabled, eviction policy = `allkeys-lru`
- [ ] Set up Upstash alerts: error rate > 1%, p99 latency > 2s
- [ ] Vercel Analytics + Speed Insights enabled
- [ ] Sentry for error tracking (no PII in error context)
- [ ] Test production: full account link flow on production env
- [ ] Update `README.md` with setup instructions

**Checkpoint**: Production URL loads. Accounts sync. No console errors. Monitoring dashboards live.

---

## Completion estimates

| Milestone | Days | Calendar estimate |
|-----------|------|-------------------|
| MVP: new UI + US accounts | Days 6-10 | ~2 weeks from start |
| India integration | Days 2-4 | Runs in parallel with UI |
| Net worth engine | Day 5 | Before UI |
| Security hardening | Days 11-12 | Week 3 |
| Compliance + privacy | Days 13-14 | Week 3-4 |
| Testing + deployment | Days 15-16 | Week 4 |
| **Total** | **16 sessions** | **~4 weeks** |

Note: "Day" = one focused work session, not necessarily a calendar day. Sessions can be shorter or longer depending on complexity discovered.

---

## Resume instructions

After any interruption (session end, token limit, error):

1. Read this file (`PLAN.md`)
2. Find the last day with `[✓]` on all its sub-items
3. The next day is where to resume
4. Check git log for what was actually committed vs what this plan says is done
5. If a day is partially done (`[→]`), re-read the day's section and continue from the first `[ ]` sub-item

---

## Open questions (resolve before Day 2)

- [ ] **Setu AA sandbox credentials** — user needs to sign up at `developers.setu.co` and get sandbox keys
- [ ] **India account types in scope** — confirm: savings, FD, mutual funds? NPS? EPF (requires employer)?
- [ ] **Equity comp** — is manual entry acceptable for MVP, or does user have a Carta account?
- [ ] **AWS account** — needed for KMS on Day 14; user provides or we use Vercel env var key initially
