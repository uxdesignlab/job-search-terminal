import { describe, expect, it } from "vitest";
import {
  beginScanActivity,
  cancelScanActivity,
  endScanActivity,
  getScanActivitySignal,
  getActiveScans,
  recordCareerBoardProgress,
  recordScanSourceProgress,
} from "@/lib/scanner/scan-activity";

describe("scan activity", () => {
  it("tracks a running scan's sources and board counts until it ends", () => {
    const id = beginScanActivity("scheduled", new Date("2026-11-24T14:00:00Z"));
    recordScanSourceProgress(id, { sourceId: "dice", sourceLabel: "Dice", status: "running", detail: "" });
    recordScanSourceProgress(id, { sourceId: "dice", sourceLabel: "Dice", status: "completed", detail: "" });
    recordCareerBoardProgress(id, 120, 400);

    const [scan] = getActiveScans().filter((s) => s.id === id);
    expect(scan.trigger).toBe("scheduled");
    expect(scan.sources).toEqual([{ sourceId: "dice", sourceLabel: "Dice", status: "completed", detail: "" }]);
    expect([scan.careerChecked, scan.careerTotal]).toEqual([120, 400]);

    endScanActivity(id);
    expect(getActiveScans().some((s) => s.id === id)).toBe(false);
  });

  it("ignores updates for a scan that already ended", () => {
    const id = beginScanActivity("manual");
    endScanActivity(id);
    recordCareerBoardProgress(id, 1, 2);
    expect(getActiveScans().some((s) => s.id === id)).toBe(false);
  });
});

describe("stopping a scan", () => {
  it("aborts that scan's signal and marks it as stopping", () => {
    const id = beginScanActivity("scheduled");
    const signal = getScanActivitySignal(id);
    expect(signal.aborted).toBe(false);
    expect(cancelScanActivity(id)).toBe(true);
    expect(signal.aborted).toBe(true);
    expect(getActiveScans().find((s) => s.id === id)?.cancelling).toBe(true);
    endScanActivity(id);
  });

  it("returns false for a scan that is no longer running", () => {
    const id = beginScanActivity("manual");
    endScanActivity(id);
    expect(cancelScanActivity(id)).toBe(false);
  });
});
