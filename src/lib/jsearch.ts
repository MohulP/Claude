import { env } from "@/env";
import { SEARCH_QUERY } from "@/lib/constants";
import type { RawPosting } from "@/lib/seed-data";

/**
 * Upstream job-source client (PRD §5.1).
 *
 * Queries JSearch (RapidAPI) or SerpAPI Google Jobs with the PRD search string
 * and normalizes results into `RawPosting`s. When neither key is configured the
 * functions resolve to an empty list and the pipeline relies on local data.
 */

function hoursAgo(iso: string | undefined): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.round((Date.now() - t) / 3_600_000));
}

/** JSearch (RapidAPI). Docs: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch */
async function fetchJSearch(): Promise<RawPosting[]> {
  if (!env.JSEARCH_API_KEY) return [];

  const url =
    "https://jsearch.p.rapidapi.com/search?" +
    new URLSearchParams({
      query: SEARCH_QUERY,
      page: "1",
      num_pages: "1",
      date_posted: "month",
    });

  const res = await fetch(url, {
    headers: {
      "X-RapidAPI-Key": env.JSEARCH_API_KEY,
      "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    },
  });
  if (!res.ok) throw new Error(`JSearch responded ${res.status}`);

  const json = (await res.json()) as { data?: any[] };
  return (json.data ?? []).map((j) => ({
    externalId: `jsearch-${j.job_id}`,
    title: j.job_title ?? "Product Manager",
    company: j.employer_name ?? "",
    location: [j.job_city, j.job_state].filter(Boolean).join(", ") || "San Francisco, CA",
    remote: Boolean(j.job_is_remote),
    postedHoursAgo: hoursAgo(j.job_posted_at_datetime_utc),
    url: j.job_apply_link ?? j.job_google_link ?? "",
    description: j.job_description ?? "",
  }));
}

/** SerpAPI Google Jobs. Docs: https://serpapi.com/google-jobs-api */
async function fetchSerpApi(): Promise<RawPosting[]> {
  if (!env.SERPAPI_API_KEY) return [];

  const url =
    "https://serpapi.com/search.json?" +
    new URLSearchParams({
      engine: "google_jobs",
      q: SEARCH_QUERY,
      location: "California, United States",
      api_key: env.SERPAPI_API_KEY,
    });

  const res = await fetch(url);
  if (!res.ok) throw new Error(`SerpAPI responded ${res.status}`);

  const json = (await res.json()) as { jobs_results?: any[] };
  return (json.jobs_results ?? []).map((j, i) => ({
    externalId: `serpapi-${j.job_id ?? i}`,
    title: j.title ?? "Product Manager",
    company: j.company_name ?? "",
    location: j.location ?? "San Francisco, CA",
    remote: /remote/i.test(j.location ?? ""),
    postedHoursAgo: hoursAgo(j.detected_extensions?.posted_at),
    url: j.share_link ?? j.apply_options?.[0]?.link ?? "",
    description: j.description ?? "",
  }));
}

/** Fetch from whichever upstream sources are configured. Never throws upward. */
export async function fetchLivePostings(): Promise<RawPosting[]> {
  const results = await Promise.allSettled([fetchJSearch(), fetchSerpApi()]);
  const postings: RawPosting[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") postings.push(...r.value);
    else console.error("[apextrack] upstream fetch failed:", r.reason);
  }
  return postings;
}
