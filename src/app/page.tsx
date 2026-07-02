import { Dashboard } from "@/components/dashboard/dashboard";

/**
 * ApexTrack root — the single flat-hierarchy dashboard from the PRD wireframe
 * (§4). All data is fetched client-side from the local cache via /api/jobs so
 * page load stays fast and the 6-hour auto-refresh loop can run non-blocking.
 */
export default function Page() {
  return <Dashboard />;
}
