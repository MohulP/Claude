import { z } from "zod";

/**
 * Runtime validation for ApexTrack's environment.
 *
 * ApexTrack is designed to run with zero external secrets — when no upstream
 * job-API key is configured the ingestion pipeline transparently falls back to
 * the curated local dataset (see `src/lib/seed-data.ts`). Every integration is
 * therefore optional, and the schema only fails fast on a malformed value, not
 * a missing one.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // Local cache (SQLite by default; point at PostgreSQL for production).
  DATABASE_URL: z.string().min(1).default("file:./dev.db"),

  // Upstream job sources (PRD §5.1). Either may be supplied; both optional.
  JSEARCH_API_KEY: z.string().optional(), // RapidAPI JSearch
  SERPAPI_API_KEY: z.string().optional(), // SerpAPI Google Jobs

  // Optional shared secret guarding the /api/cron/refresh pulse endpoint.
  CRON_SECRET: z.string().optional(),

  // Optional key for the GenAI resume-tailor agent. Falls back to a local,
  // deterministic strategy generator when absent (no data leaves the box).
  ANTHROPIC_API_KEY: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment variables. Check the server logs for details.");
  }

  return parsed.data;
}

export const env = loadEnv();

/** True when at least one live job source is configured. */
export const hasLiveJobSource = Boolean(env.JSEARCH_API_KEY || env.SERPAPI_API_KEY);
