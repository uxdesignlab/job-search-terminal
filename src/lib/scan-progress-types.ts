import type { ScanJobResultSummary } from "@/lib/scan-result-types";

export type JobDiscoverySourceId = "career-sites" | "adzuna" | "dice" | "himalayas";

export type JobDiscoverySourceStatus = "pending" | "running" | "completed" | "skipped" | "failed";

export type JobDiscoveryProgressUpdate = {
  sourceId: JobDiscoverySourceId;
  sourceLabel: string;
  status: JobDiscoverySourceStatus;
  detail: string;
};

export type JobDiscoveryScanStreamEvent =
  /** First event: the scan's activity id, which the scan window's Stop scan button sends back. */
  | { type: "started"; scanId: string }
  | { type: "progress"; progress: JobDiscoveryProgressUpdate }
  | { type: "result"; summary: ScanJobResultSummary }
  | { type: "error"; message: string };
