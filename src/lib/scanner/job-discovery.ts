import { classifyScanErrorMessage } from "@/lib/scan-error-category";
import { SCAN_RESULT_JOBS_PREVIEW_MAX } from "@/lib/scan-result-constants";
import type { ScanJobResultSummary } from "@/lib/scan-result-types";
import { getAISettings, getScanSchedule, getTitleFilters, getUserProfile } from "@/lib/db/queries";
import type { FreshnessWindowHours, ScanTrigger } from "@/lib/db/types";
import type { JobDiscoveryProgressUpdate, JobDiscoverySourceId } from "@/lib/scan-progress-types";
import { careerOpsRunToJobSummary } from "@/lib/careerops-scan-to-summary";
import { runAggregatorScan } from "./aggregator-scanner";
import { ATS_HOST_LABEL, runCareerOpsScanner, type AtsType } from "./careerops-scanner";
import { enqueueDeferredBoards, getBoardPriorities, getQueuedBoardNames } from "./board-catch-up";
import {
  beginScanActivity,
  endScanActivity,
  getScanActivitySignal,
  recordCareerBoardProgress,
  recordScanSourceProgress,
} from "./scan-activity";

/** Career-site progress reaches the stream at most this often, to keep the dialog calm. */
const CAREER_PROGRESS_INTERVAL_MS = 1_000;
import { runDiceScan } from "./dice-scanner";
import { runHimalayasScan } from "./himalayas-scanner";
import { DEFAULT_FRESHNESS_WINDOW_HOURS } from "./freshness";

export async function runJobDiscoveryScan(input: {
  trigger: ScanTrigger;
  freshnessWindowHours?: FreshnessWindowHours;
  onProgress?: (update: JobDiscoveryProgressUpdate) => void;
  /** Told the activity id at once, so a caller can offer Stop scan (`cancelScanActivity`). */
  onStart?: (activityId: string) => void;
}): Promise<ScanJobResultSummary> {
  // Registered for the Dashboard's live activity panel, which shows scans nobody is
  // watching (scheduled, or sent to the background). Always cleared, even on failure.
  const activityId = beginScanActivity(input.trigger);
  try {
    input.onStart?.(activityId);
  } catch {
    // Like progress, telling the caller must never interrupt the scan.
  }
  try {
    return await runJobDiscoveryScanTracked(input, activityId);
  } finally {
    endScanActivity(activityId);
  }
}

async function runJobDiscoveryScanTracked(
  input: {
    trigger: ScanTrigger;
    freshnessWindowHours?: FreshnessWindowHours;
    onProgress?: (update: JobDiscoveryProgressUpdate) => void;
  },
  activityId: string,
): Promise<ScanJobResultSummary> {
  const settings = getAISettings();
  const profile = getUserProfile();
  const titleFilters = getTitleFilters();
  const freshnessWindowHours = input.freshnessWindowHours ?? DEFAULT_FRESHNESS_WINDOW_HOURS;
  const hasAdzuna = Boolean(settings.adzunaAppId && settings.adzunaApiKey);
  // Stop scan reaches every source: none starts another search once this is aborted.
  const signal = getScanActivitySignal(activityId);

  const reportProgress = (update: JobDiscoveryProgressUpdate) => {
    recordScanSourceProgress(activityId, update);
    try {
      input.onProgress?.(update);
    } catch {
      // Progress reporting must never interrupt a scan if the client disconnects.
    }
  };

  const runSource = async <T>(
    sourceId: JobDiscoverySourceId,
    sourceLabel: string,
    runningDetail: string,
    run: () => Promise<T>,
    completedDetail: (result: T) => string,
  ): Promise<T> => {
    reportProgress({ sourceId, sourceLabel, status: "running", detail: runningDetail });
    try {
      const result = await run();
      reportProgress({ sourceId, sourceLabel, status: "completed", detail: completedDetail(result) });
      return result;
    } catch (error) {
      reportProgress({
        sourceId,
        sourceLabel,
        status: "failed",
        detail: error instanceof Error ? error.message : "Scan failed",
      });
      throw error;
    }
  };

  reportProgress({
    sourceId: "career-sites",
    sourceLabel: "Company career sites",
    status: "pending",
    detail: "Waiting to scan enabled Greenhouse, Ashby, and Lever sources",
  });
  reportProgress({
    sourceId: "dice",
    sourceLabel: "Dice",
    status: "pending",
    detail: "Waiting to search Dice",
  });
  reportProgress({
    sourceId: "himalayas",
    sourceLabel: "Himalayas",
    status: "pending",
    detail: "Waiting to search Himalayas",
  });
  reportProgress({
    sourceId: "adzuna",
    sourceLabel: "Adzuna",
    status: hasAdzuna ? "pending" : "skipped",
    detail: hasAdzuna ? "Waiting to search Adzuna" : "Not configured",
  });

  const [careerOps, adzuna, dice, himalayas] = await Promise.all([
    runSource(
      "career-sites",
      "Company career sites",
      "Checking enabled Greenhouse, Ashby, and Lever sources",
      () =>
        runCareerOpsScanner({
          trigger: input.trigger,
          freshnessWindowHours,
          signal,
          priorities: getBoardPriorities(),
          skipNames: getQueuedBoardNames(),
          onDeferred: (boards, runId) => enqueueDeferredBoards(boards, runId),
          onBoardProgress: (() => {
            let lastSent = 0;
            return (checked: number, total: number, moved: Partial<Record<AtsType, number>>) => {
              const movedByLabel = Object.fromEntries(
                Object.entries(moved).map(([host, n]) => [ATS_HOST_LABEL[host as AtsType], n ?? 0]),
              );
              recordCareerBoardProgress(activityId, checked, total, movedByLabel);
              const now = Date.now();
              if (checked > 0 && checked < total && now - lastSent < CAREER_PROGRESS_INTERVAL_MS) return;
              lastSent = now;
              if (checked === 0) return;
              reportProgress({
                sourceId: "career-sites",
                sourceLabel: "Company career sites",
                status: "running",
                detail: `Checked ${checked.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} company job pages`,
              });
            };
          })(),
        }),
      (result) => {
        const checked = `Checked ${result.companiesScanned} company ${result.companiesScanned === 1 ? "source" : "sources"}`;
        if (result.stoppedEarly) return `${checked} — stopped early, the rest wait for the next scan`;
        const later = (result.rateLimited ?? []).reduce((sum, h) => sum + h.deferred, 0) + (result.alreadyQueued ?? 0);
        return later > 0 ? `${checked} — ${later} will be checked in the background` : checked;
      },
    ),
    hasAdzuna
      ? runSource(
          "adzuna",
          "Adzuna",
          "Searching Adzuna for your title keywords",
          () =>
            runAggregatorScan(
              {
                adzunaAppId: settings.adzunaAppId,
                adzunaApiKey: settings.adzunaApiKey,
                titles: profile.targetRoles,
                locations: profile.preferredLocations,
                remotePreference: profile.remotePreference,
                titleFilters,
                freshnessWindowHours,
                signal,
              },
              // Adzuna fans out over several queries and can take a while to say
              // nothing. Surfacing each one names the terms actually searched,
              // so a zero is legible instead of merely disappointing.
              (detail) =>
                reportProgress({ sourceId: "adzuna", sourceLabel: "Adzuna", status: "running", detail }),
            ),
          (result) => {
            const found = `${result.totalFound} ${result.totalFound === 1 ? "listing" : "listings"} found`;
            const outOfScope =
              result.preferenceFiltered > 0 ? `, ${result.preferenceFiltered} outside your locations` : "";
            return `Checked Adzuna — ${found}${outOfScope}`;
          },
        )
      : null,
    runSource(
      "dice",
      "Dice",
      "Searching saved roles and locations on Dice",
      () =>
        runDiceScan({
          titles: profile.targetRoles,
          locations: profile.preferredLocations,
          remotePreference: profile.remotePreference,
          titleFilters,
          freshnessWindowHours,
          signal,
        }),
      (result) => `Checked Dice — ${result.totalFound} ${result.totalFound === 1 ? "listing" : "listings"} found`,
    ),
    runSource(
      "himalayas",
      "Himalayas",
      "Searching Himalayas for your title keywords",
      () =>
        runHimalayasScan(
          {
            titleFilters,
            targetRoles: profile.targetRoles,
            freshnessWindowHours,
            scanIntervalHours: getScanSchedule().intervalHours,
            signal,
          },
          // One search per keyword; naming each makes a slow or empty run legible.
          (detail) =>
            reportProgress({ sourceId: "himalayas", sourceLabel: "Himalayas", status: "running", detail }),
        ),
      (result) => `Checked Himalayas — ${result.totalFound} recent ${result.totalFound === 1 ? "posting" : "postings"} found`,
    ),
  ]);

  const careerSummary = careerOpsRunToJobSummary(careerOps, "All enabled sources");
  const adzunaErrors =
    adzuna?.errors.map((error) => ({
      company: "Adzuna",
      error,
      category: classifyScanErrorMessage(error),
    })) ?? [];
  const diceErrors = dice.errors.map((error) => ({
    company: "Dice",
    error,
    category: classifyScanErrorMessage(error),
  }));
  const himalayasErrors = himalayas.errors.map((error) => ({
    company: "Himalayas",
    error,
    category: classifyScanErrorMessage(error),
  }));
  const allJobs = [
    ...careerOps.jobs.map((job) => ({ title: job.title, url: job.url, company: job.company })),
    ...(adzuna?.jobs ?? []),
    ...dice.jobs,
    ...himalayas.jobs,
  ];
  const max = SCAN_RESULT_JOBS_PREVIEW_MAX;

  return {
    ...careerSummary,
    status:
      careerSummary.status === "failed"
        ? "failed"
        : careerSummary.status === "completed_with_errors" ||
            adzuna?.status === "error" ||
            adzunaErrors.length > 0 ||
            (dice.status === "error" && diceErrors.length > 0) ||
            (himalayas.status === "error" && himalayasErrors.length > 0)
          ? "completed_with_errors"
          : "completed",
    newJobsCount: careerSummary.newJobsCount + (adzuna?.imported ?? 0) + dice.imported + himalayas.imported,
    totalJobsFound: careerSummary.totalJobsFound + (adzuna?.totalFound ?? 0) + dice.totalFound + himalayas.totalFound,
    duplicateCount: careerSummary.duplicateCount + (adzuna?.duplicates ?? 0) + dice.duplicates + himalayas.duplicates,
    errors: [...careerSummary.errors, ...adzunaErrors, ...diceErrors, ...himalayasErrors],
    jobs: allJobs.slice(0, max),
    jobsTotal: allJobs.length > max ? allJobs.length : undefined,
    freshCount: (careerOps.freshCount ?? careerOps.newJobsCount) + (adzuna?.fresh ?? 0) + dice.fresh + himalayas.fresh,
    unknownDateCount: (careerOps.unknownDateCount ?? 0) + (adzuna?.unknownDate ?? 0) + dice.unknownDate + himalayas.unknownDate,
    staleFilteredCount: (careerOps.staleFilteredCount ?? 0) + (adzuna?.staleFiltered ?? 0) + dice.staleFiltered + himalayas.staleFiltered,
    preferenceFilteredCount: adzuna?.preferenceFiltered ?? 0,
    // From the scan's own signal, not the career-site result: Stop pressed after the
    // company pages were done still cut the other sources short.
    ...(signal.aborted ? { stoppedEarly: true } : {}),
  };
}
