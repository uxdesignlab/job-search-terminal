import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

let tempDir: string | null = null;

async function loadFresh(cap?: string) {
  vi.resetModules();
  tempDir = mkdtempSync(path.join(os.tmpdir(), "jst-brave-"));
  process.env.JST_DATABASE_PATH = path.join(tempDir, "test.sqlite");
  if (cap === undefined) delete process.env.JST_BRAVE_MONTHLY_CAP;
  else process.env.JST_BRAVE_MONTHLY_CAP = cap;
  const client = await import("@/lib/db/client");
  client.getDatabase();
  return import("@/lib/integrations/brave-budget");
}

afterEach(async () => {
  const client = await import("@/lib/db/client").catch(() => null);
  client?.closeDatabase();
  delete process.env.JST_DATABASE_PATH;
  delete process.env.JST_BRAVE_MONTHLY_CAP;
  if (tempDir) {
    rmSync(tempDir, { recursive: true, force: true });
    tempDir = null;
  }
});

const NOW = new Date("2026-12-12T15:00:00Z");

describe("Brave monthly cap", () => {
  it("defaults to 250 a month and counts every caller toward it", async () => {
    const brave = await loadFresh();
    brave.reserveBraveRequest("compensation", NOW);
    brave.reserveBraveRequest("source_discovery", NOW);
    expect(brave.getBraveUsage(NOW)).toMatchObject({ period: "2026-12", used: 2, cap: 250, left: 248, nearCap: false, capReached: false });
    // Last month does not count.
    expect(brave.getBraveUsage(new Date("2027-01-02T00:00:00Z")).used).toBe(0);
  });

  it("refuses the request past the cap and does not count it", async () => {
    const brave = await loadFresh("2");
    brave.reserveBraveRequest("posting_resolver", NOW);
    brave.reserveBraveRequest("posting_resolver", NOW);
    expect(() => brave.reserveBraveRequest("posting_resolver", NOW)).toThrow(brave.BraveCapReachedError);
    expect(() => brave.reserveBraveRequest("compensation", NOW)).toThrow(/limit of 2 searches is used up/);
    expect(brave.getBraveUsage(NOW)).toMatchObject({ used: 2, capReached: true, nearCap: true });
  });

  it("warns from 80% of the cap", async () => {
    const brave = await loadFresh("5");
    for (let i = 0; i < 4; i++) brave.reserveBraveRequest("source_discovery", NOW);
    expect(brave.getBraveUsage(NOW)).toMatchObject({ used: 4, nearCap: true, capReached: false });
  });

  it("sends nothing when the count cannot be read", async () => {
    const brave = await loadFresh();
    const client = await import("@/lib/db/client");
    client.getDatabase().exec("drop table brave_usage");
    expect(() => brave.reserveBraveRequest("compensation", NOW)).toThrow(/could not be read/);
  });

  it("stops Search for companies before Brave once the cap is reached", async () => {
    const brave = await loadFresh("0");
    // Discovery writes data/discovered-sources.json under the working folder; run it in
    // the temp folder so a test run never touches a real checkout's file.
    const cwd = process.cwd();
    process.chdir(tempDir!);
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const { runSearchDiscovery } = await import("@/lib/scanner/source-discovery");
      const summary = await runSearchDiscovery("test-key").catch((e: Error) => e);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(brave.getBraveUsage().used).toBe(0);
      expect(JSON.stringify(summary)).toMatch(/Brave Search is paused/);
    } finally {
      fetchSpy.mockRestore();
      process.chdir(cwd);
    }
  });
});
