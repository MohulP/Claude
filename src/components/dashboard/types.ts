import type { JobDTO } from "@/lib/jobs";
import type { RecencyBucketId } from "@/lib/constants";

export type { JobDTO };

export interface DashboardFilters {
  recency: RecencyBucketId;
  tiers: number[];
  minBasePay: number;
  highCompOnly: boolean;
  remoteOnly: boolean;
}

export interface JobsResponse {
  jobs: JobDTO[];
  metrics: { total: number; tier1: number; tier2: number };
  lastSync: string | null;
}

export interface TailoredStrategy {
  headline: string;
  emphasize: string[];
  bridge: string[];
  bullets: string[];
}

export interface NetworkResult {
  org: string;
  suggestions: { role: string; rationale: string; degree: 1 | 2 }[];
}
