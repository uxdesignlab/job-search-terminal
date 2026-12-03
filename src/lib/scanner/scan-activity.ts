/**
 * What job-discovery scans are running right now, with live progress, so the
 * Dashboard can show a scan the user is not watching: the scheduled scan that runs
 * by itself, or one sent to the background with "Keep working while it scans".
 *
 * Held on `globalThis`, not in a module variable: Next.js may load this module
 * separately for API routes and for `instrumentation.ts` (which runs scheduled
 * scans), and each copy would otherwise keep its own list. In-memory on purpose:
 * a scan cannot outlive the server process, so neither should its record.
 */
import type { ScanTrigger } from "@/lib/db/types";
import type { JobDiscoveryProgressUpdate, JobDiscoverySourceId } from "@/lib/scan-progress-types";

export type ActiveScan = {
  id: string;
  trigger: ScanTrigger;
  startedAt: string;
  /** Latest progress per source, in the order sources first reported. */
  sources: JobDiscoveryProgressUpdate[];
  /** Company job pages checked so far, and how many this scan set out to check. */
  careerChecked: number;
  careerTotal: number;
  /** Company pages handed to the background check so far, by host label ("Greenhouse"). */
  movedToBackground: Record<string, number>;
  /** True once someone pressed Stop scan; the scan is wrapping up and saving what it found. */
  cancelling: boolean;
};

const store = globalThis as typeof globalThis & {
  __jstActiveScans?: Map<string, ActiveScan>;
  __jstScanControllers?: Map<string, AbortController>;
};

function scans(): Map<string, ActiveScan> {
  store.__jstActiveScans ??= new Map();
  return store.__jstActiveScans;
}

/** Kept apart from `ActiveScan` so the record stays plain JSON for the activity route. */
function controllers(): Map<string, AbortController> {
  store.__jstScanControllers ??= new Map();
  return store.__jstScanControllers;
}

let counter = 0;

export function beginScanActivity(trigger: ScanTrigger, now = new Date()): string {
  const id = `activity-${now.getTime()}-${++counter}`;
  scans().set(id, {
    id,
    trigger,
    startedAt: now.toISOString(),
    sources: [],
    careerChecked: 0,
    careerTotal: 0,
    movedToBackground: {},
    cancelling: false,
  });
  controllers().set(id, new AbortController());
  return id;
}

/** Aborted when someone presses Stop scan. Never aborted for an unknown id. */
export function getScanActivitySignal(id: string): AbortSignal {
  return controllers().get(id)?.signal ?? new AbortController().signal;
}

/**
 * Asks a running scan to stop. Returns false when no such scan is running (it may
 * have just finished). The scan itself decides how to wind down; see
 * `runCareerOpsScanner`'s `signal`.
 */
export function cancelScanActivity(id: string): boolean {
  const scan = scans().get(id);
  const controller = controllers().get(id);
  if (!scan || !controller) return false;
  scan.cancelling = true;
  controller.abort();
  return true;
}

export function recordScanSourceProgress(id: string, update: JobDiscoveryProgressUpdate) {
  const scan = scans().get(id);
  if (!scan) return;
  const index = scan.sources.findIndex((s) => s.sourceId === update.sourceId);
  if (index === -1) scan.sources.push(update);
  else scan.sources[index] = update;
}

export function recordCareerBoardProgress(
  id: string,
  checked: number,
  total: number,
  movedToBackground: Record<string, number> = {},
) {
  const scan = scans().get(id);
  if (!scan) return;
  scan.careerChecked = checked;
  scan.careerTotal = total;
  scan.movedToBackground = movedToBackground;
}

export function endScanActivity(id: string) {
  scans().delete(id);
  controllers().delete(id);
}

export function getActiveScans(): ActiveScan[] {
  return [...scans().values()].map((s) => ({ ...s, sources: [...s.sources], movedToBackground: { ...s.movedToBackground } }));
}

export type { JobDiscoverySourceId };
