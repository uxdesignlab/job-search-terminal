import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobPreferenceProfile } from "@/lib/jobs/preference-fit";

let tempDir: string | null = null;

const profile: JobPreferenceProfile = {
  location: "Chicago, IL",
  preferredLocations: ["United States"],
  remoteLocations: [],
  remotePreference: "local-or-remote",
  workPreferences: ["Remote first"],
  workModes: ["remote", "hybrid", "onsite"],
  constraints: [],
  dealBreakers: [],
};

async function load() {
  vi.resetModules();
  tempDir = mkdtempSync(path.join(os.tmpdir(), "jst-catch-up-"));
  process.env.JST_DATABASE_PATH = path.join(tempDir, "test.sqlite");
  const client = await import("@/lib/db/client");
  client.getDatabase();
  const catchUp = await import("@/lib/scanner/board-catch-up");
  const scanner = await import("@/lib/scanner/careerops-scanner");
  const context = () =>
    scanner.createBoardJobContext({
      titleFilter: { positive: ["Product Design"], negative: [] },
      profile,
      freshnessWindowHours: 168,
      now: new Date("2026-08-17T12:00:00Z"),
      dedup: scanner.emptyDedupKeys(),
    });
  return { client, catchUp, scanner, context };
}

const board = (name: string, priority = 0) => ({
  name,
  apiType: "greenhouse" as const,
  apiUrl: `https://boards-api.greenhouse.io/v1/boards/${name}/jobs`,
  priority,
});

const ashbyBoard = (name: string) => ({
  name,
  apiType: "ashby" as const,
  apiUrl: `https://api.ashbyhq.com/posting-api/job-board/${name}`,
  priority: 0,
});

const payload = (name: string) => ({
  jobs: [
    {
      title: "Director, Product Design",
      absolute_url: `https://job-boards.greenhouse.io/${name}/jobs/1`,
      location: { name: "Remote" },
      updated_at: "2026-08-16T00:00:00Z",
    },
  ],
});

const nameOf = (url: string) => url.match(/boards\/([^/]+)\/jobs/)?.[1] ?? url;

beforeEach(() => {
  delete process.env.JST_DATABASE_PATH;
});

afterEach(async () => {
  const client = await import("@/lib/db/client").catch(() => null);
  client?.closeDatabase();
  delete process.env.JST_DATABASE_PATH;
  if (tempDir) {
    rmSync(tempDir, { recursive: true, force: true });
    tempDir = null;
  }
});

describe("board catch-up", () => {
  it("waits a minute after the refusal, then checks boards highest priority first and adds what it finds", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("low"), board("high", 2)], "scan-1", t0);

    const paused = catchUp.getCatchUpStatus(t0);
    expect(paused.state).toBe("paused");
    expect(paused.total).toBe(2);
    expect(paused.hosts).toEqual(["Greenhouse"]);

    const fetched: string[] = [];
    const fetcher = async (url: string) => {
      fetched.push(nameOf(url));
      return payload(nameOf(url));
    };
    // Still inside the pause: nothing is sent.
    expect(await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => t0 })).toBe("waiting");
    expect(fetched).toEqual([]);

    const later = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1000);
    expect(await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => later })).toBe("checked");
    expect(fetched).toEqual(["high"]);
    // Batch grows after a clean tick.
    expect(await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => later })).toBe("checked");
    expect(fetched).toEqual(["high", "low"]);
    expect(await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => later })).toBe("finished");

    const done = catchUp.getCatchUpStatus(later);
    expect(done.state).toBe("finished");
    expect(done.checked).toBe(2);
    expect(done.newJobsCount).toBe(2);
    expect(done.foundJobIds).toHaveLength(2);
  });

  it("backs off longer each time the host refuses again, and keeps the board", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("a")], "scan-1", t0);

    const refuse = async () => {
      throw new Error("HTTP 429");
    };
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    expect(await catchUp.runCatchUpTick({ fetcher: refuse, context, isSourceEnabled: () => true, now: () => t1 })).toBe("rate_limited");

    const s1 = catchUp.getCatchUpStatus(t1);
    expect(s1.state).toBe("paused");
    expect(s1.remaining).toBe(1);
    expect(new Date(s1.pausedUntil!).getTime() - t1.getTime()).toBe(catchUp.INITIAL_BACKOFF_MS);

    const t2 = new Date(new Date(s1.pausedUntil!).getTime() + 1);
    await catchUp.runCatchUpTick({ fetcher: refuse, context, isSourceEnabled: () => true, now: () => t2 });
    const s2 = catchUp.getCatchUpStatus(t2);
    expect(new Date(s2.pausedUntil!).getTime() - t2.getTime()).toBe(catchUp.INITIAL_BACKOFF_MS * 2);
  });

  it("drops a board that fails for another reason instead of retrying it forever", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("gone")], "scan-1", t0);
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    await catchUp.runCatchUpTick({
      fetcher: async () => {
        throw new Error("HTTP 404");
      },
      context,
      isSourceEnabled: () => true,
      now: () => t1,
    });
    expect(catchUp.getCatchUpStatus(t1).remaining).toBe(0);
  });

  it("joins a second scan's boards to a check still running, without double counting", async () => {
    const { catchUp } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("a"), board("b")], "scan-1", t0);
    catchUp.enqueueDeferredBoards([board("b"), board("c")], "scan-2", t0);
    const status = catchUp.getCatchUpStatus(t0);
    expect(status.total).toBe(3);
    expect(status.remaining).toBe(3);
    expect([...catchUp.getQueuedBoardNames()].sort()).toEqual(["a", "b", "c"]);
  });

  it("goes quiet a day after finishing", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("a")], "scan-1", t0);
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    const fetcher = async (url: string) => payload(nameOf(url));
    await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => t1 });
    await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => t1 });
    expect(catchUp.getCatchUpStatus(t1).state).toBe("finished");
    const nextDay = new Date(t1.getTime() + catchUp.FINISHED_VISIBLE_MS + 1);
    expect(catchUp.getCatchUpStatus(nextDay).state).toBe("idle");
  });

  it("keeps checking a host that answers while another host is paused", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("gh-1"), board("gh-2"), ashbyBoard("ash-1"), ashbyBoard("ash-2")], "scan-1", t0);
    const fetched: string[] = [];
    const fetcher = async (url: string) => {
      fetched.push(url.includes("greenhouse") ? `gh:${nameOf(url)}` : `ash:${url.split("/").at(-1)}`);
      if (url.includes("greenhouse")) throw new Error("HTTP 429");
      return { jobs: [] };
    };
    const deps = { fetcher, context, isSourceEnabled: () => true };

    // Greenhouse refuses again; Ashby answers in the same tick.
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    expect(await catchUp.runCatchUpTick({ ...deps, now: () => t1 })).toBe("rate_limited");
    expect([...fetched].sort()).toEqual(["ash:ash-1", "gh:gh-1"]);

    // Two seconds later Greenhouse is still paused, but Ashby carries on.
    fetched.length = 0;
    const t2 = new Date(t1.getTime() + 2_000);
    expect(await catchUp.runCatchUpTick({ ...deps, now: () => t2 })).toBe("checked");
    expect(fetched).toEqual(["ash:ash-2"]);

    // With only paused Greenhouse boards left, the check reads as paused.
    const status = catchUp.getCatchUpStatus(t2);
    expect(status.state).toBe("paused");
    expect(status.remaining).toBe(2);
  });

  it("drops boards whose source was disabled or deleted while waiting, without fetching them", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("kept"), board("switched-off")], "scan-1", t0);
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    const fetched: string[] = [];
    const fetcher = async (url: string) => {
      fetched.push(nameOf(url));
      return payload(nameOf(url));
    };
    await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: (n) => n !== "switched-off", now: () => t1 });
    expect(fetched).toEqual(["kept"]);
    const status = catchUp.getCatchUpStatus(t1);
    expect(status.total).toBe(1);
    expect(status.remaining).toBe(0);
  });

  it("speeds up after its first pause has passed (the expired pause is not re-applied)", async () => {
    const { catchUp, context, client } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards(["a", "b", "c", "d", "e", "f", "g"].map((n) => board(n)), "scan-1", t0);
    const fetched: string[] = [];
    const fetcher = async (url: string) => {
      fetched.push(nameOf(url));
      return { jobs: [] };
    };
    const deps = { fetcher, context, isSourceEnabled: () => true };
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    await catchUp.runCatchUpTick({ ...deps, now: () => t1 });
    await catchUp.runCatchUpTick({ ...deps, now: () => new Date(t1.getTime() + 2_000) });
    await catchUp.runCatchUpTick({ ...deps, now: () => new Date(t1.getTime() + 4_000) });
    // 1, then 2, then 3 boards per tick.
    expect(fetched).toEqual(["a", "b", "c", "d", "e", "f"]);
    const row = client.getDatabase().prepare("select host_pacing_json from board_catch_up_state").get() as {
      host_pacing_json: string;
    };
    expect(JSON.parse(row.host_pacing_json).greenhouse).toMatchObject({ pausedUntil: null, batchSize: 3 });
  });

  it("moves past a board whose request never settles, so the next tick still runs", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("stuck", 2), board("fine")], "scan-1", t0);
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    const fetcher = (url: string) =>
      nameOf(url) === "stuck" ? new Promise<unknown>(() => {}) : Promise.resolve(payload(nameOf(url)));
    const deps = { fetcher, context, isSourceEnabled: () => true, now: () => t1, boardDeadlineMs: 20 };
    expect(await catchUp.runCatchUpTick(deps)).toBe("checked");
    expect(await catchUp.runCatchUpTick(deps)).toBe("checked");
    expect(await catchUp.runCatchUpTick(deps)).toBe("finished");
    const done = catchUp.getCatchUpStatus(t1);
    expect(done.checked).toBe(2);
    expect(done.newJobsCount).toBe(1);
  });

  it("says it is waiting, with no estimate, while a scan holds it", async () => {
    const { catchUp } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("a")], "scan-1", t0);
    const counter = globalThis as typeof globalThis & { __jstActiveCareerScans?: number };
    counter.__jstActiveCareerScans = 1;
    try {
      const status = catchUp.getCatchUpStatus(new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1));
      expect(status.waitingForScan).toBe(true);
      expect(status.state).toBe("running");
      expect(status.etaMinutes).toBeNull();
    } finally {
      counter.__jstActiveCareerScans = 0;
    }
    expect(catchUp.getCatchUpStatus(t0).waitingForScan).toBe(false);
  });

  it("Stop ends the check, keeps what it found, and frees its boards for the next scan", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("a", 2), board("b"), board("c")], "scan-1", t0);
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);
    const fetcher = async (url: string) => payload(nameOf(url));
    await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => t1 });

    expect(catchUp.stopCatchUp(t1)).toBe(true);
    const status = catchUp.getCatchUpStatus(t1);
    expect(status.state).toBe("finished");
    expect(status.stopped).toBe(true);
    expect(status.newJobsCount).toBe(1);
    expect(status.leftForNextScan).toBe(2);
    expect(catchUp.getQueuedBoardNames().size).toBe(0);
    expect(await catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => t1 })).toBe("idle");
    expect(catchUp.stopCatchUp(t1)).toBe(false);

    // A later scan's refusals start a fresh check that is not marked stopped.
    catchUp.enqueueDeferredBoards([board("d")], "scan-2", t1);
    expect(catchUp.getCatchUpStatus(t1).stopped).toBe(false);
  });

  it("a tick still fetching when its check is stopped and replaced leaves the new check alone", async () => {
    const { catchUp, context } = await load();
    const t0 = new Date("2026-08-17T12:00:00Z");
    catchUp.enqueueDeferredBoards([board("old")], "scan-1", t0);
    const t1 = new Date(t0.getTime() + catchUp.INITIAL_BACKOFF_MS + 1);

    let release: (value: unknown) => void = () => {};
    const fetcher = () => new Promise<unknown>((resolve) => (release = resolve));
    const tick = catchUp.runCatchUpTick({ fetcher, context, isSourceEnabled: () => true, now: () => t1 });
    await new Promise((r) => setTimeout(r, 5));

    // Stop, then a new scan's refusals start a new check, re-queueing the same name.
    catchUp.stopCatchUp(t1);
    catchUp.enqueueDeferredBoards([board("old"), board("new")], "scan-2", t1);

    release(payload("old"));
    await tick;

    const status = catchUp.getCatchUpStatus(t1);
    expect(status.stopped).toBe(false);
    expect(status.total).toBe(2);
    expect(status.checked).toBe(0);
    expect(status.newJobsCount).toBe(0);
    expect([...catchUp.getQueuedBoardNames()].sort()).toEqual(["new", "old"]);
  });
});

