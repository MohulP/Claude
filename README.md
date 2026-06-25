# ApexTrack — Executive PM Discovery Engine

ApexTrack is a targeted, automated job-discovery and application-management
dashboard for leadership-level (L5–L7) Product Manager roles in the SF Bay Area.
It aggregates live Bay Area PM postings, strictly enforces company tiering and
equivalent organizational leveling, distills core competencies and pay
corridors from each JD, and refreshes on a fixed 6-hour cadence.

This is a reference implementation of the ApexTrack PRD. It runs end-to-end with
**zero external secrets** — when no upstream job-API key is configured the
pipeline falls back to a curated local dataset, so the dashboard is always
populated.

## Tech stack

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS, shadcn/ui-style primitives, Lucide icons
- **Cache / DB:** SQLite via Prisma ORM (swap the datasource to PostgreSQL for production)
- **Upstream sources (optional):** JSearch (RapidAPI) or SerpAPI Google Jobs

## How it maps to the PRD

| PRD feature | Implementation |
| --- | --- |
| §3.1 Dual-Tier Matrix | `src/lib/tiers.ts` — Tier 1 (L5/L6) and Tier 2 (L6/L7) company matrix + level gate |
| §3.1 Granular Recency Buckets | `src/lib/constants.ts` (`RECENCY_BUCKETS`) + sidebar Date Filter |
| §3.1 Automated Data Pulse | `src/app/api/cron/refresh/route.ts` (6-hour cron) + `src/lib/ingest.ts` |
| §3.1 Insight Extraction Layer | `src/lib/insight-extraction.ts` — skills + base-comp corridor parsing |
| §3.2.A Level-Sync Cross-Mapping | `src/lib/level-sync.ts` — arbitrary titles → universal IC ladder → validated company level |
| §3.2.B Match Score + Resume Tailor | `src/lib/match-score.ts`, `src/lib/resume-tailor.ts`, `src/lib/resume.ts` |
| §3.2.C Micro-Networking | `src/lib/network.ts` — backchannel / org-surface identifier |
| §3.2.D Pay-Equity Tracker | `src/lib/comp.ts` — market percentile + Top-Quartile highlighting |
| §5.2 Refresh Invariance | Frontend reads only from the local cache via `GET /api/jobs` |
| §5.2 Auto-Refresh Loop | Client polls every `21,600,000 ms` (`REFRESH_INTERVAL_MS`) |
| §6 Undisclosed-comp handling | `assessComp()` flags `[Disclosed Upon Request]` and backfills from tier/level historical bands |
| §6 Privacy | Resume profile stays in the local DB; no JD/resume text leaves the box without an opt-in API key |

## Project structure

```
prisma/
  schema.prisma              # JobPosting, ResumeProfile, IngestionRun
src/
  env.ts                     # Zod-validated env (every integration optional)
  lib/
    tiers.ts                 # Dual-Tier Matrix + company resolution + level gate
    level-sync.ts            # Level-Sync cross-mapping engine
    insight-extraction.ts    # Skill + comp extraction from JD text
    comp.ts                  # Pay-equity assessment + undisclosed backfill
    match-score.ts           # 0–100 GenAI Match Score
    resume.ts                # Local resume profile store + signals
    resume-tailor.ts         # Targeted bullet-point alignment strategy
    network.ts               # Micro-networking / backchannel identifier
    jsearch.ts               # JSearch / SerpAPI clients (optional)
    seed-data.ts             # Curated Bay Area postings (local substrate)
    ingest.ts                # The 6-hour pulse: fetch → normalize → upsert
    jobs.ts                  # Filtered read layer for the dashboard
  app/
    page.tsx                 # The single dashboard view
    api/
      jobs/route.ts                  # GET filtered postings (lazy-seeds on cold cache)
      jobs/[id]/tailor/route.ts      # POST resume-tailoring strategy
      jobs/[id]/network/route.ts     # GET backchannel suggestions
      cron/refresh/route.ts          # The 6-hour ingestion pulse
      resume/route.ts                # GET/PUT the local resume profile
  components/
    ui/                      # Button, Card, Badge, Input, Skeleton
    dashboard/               # FilterSidebar, MetricsPanel, JobCard, Dashboard
```

## Getting started

```bash
cp .env.example .env          # all values optional — defaults work out of the box
npm install
npx prisma db push            # creates the local SQLite cache (dev.db)
npm run dev                   # http://localhost:3000
```

On first load the dashboard lazily runs one ingestion pass so it is never empty.

### Enabling live job sources (optional)

Set either key in `.env` to pull live Bay Area postings alongside the local
dataset (PRD §5.1):

```
JSEARCH_API_KEY=...     # RapidAPI JSearch
SERPAPI_API_KEY=...     # SerpAPI Google Jobs
```

### The 6-hour pulse

Point a system cron at the refresh endpoint every 6 hours:

```cron
0 */6 * * *  curl -fsS -X POST https://<host>/api/cron/refresh \
               -H "Authorization: Bearer $CRON_SECRET"
```

Set `CRON_SECRET` in `.env` to require the bearer token; leave it unset for
local use. The endpoint is idempotent and the client also polls the cache on the
same 6-hour interval, so the dashboard updates without manual page manipulation.
