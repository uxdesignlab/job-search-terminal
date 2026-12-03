import { NextResponse } from "next/server";
import { cancelScanActivity } from "@/lib/scanner/scan-activity";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Stop scan button. Body: `{ id }`, the activity id from `GET /api/job-discovery/activity`.
 * The scan stops opening company pages, saves what it found, and ends; the other
 * sources finish the search they are on. 404 when that scan is no longer running.
 */
export async function POST(request: Request) {
  let id: unknown;
  try {
    id = ((await request.json()) as { id?: unknown }).id;
  } catch {
    id = undefined;
  }
  if (typeof id !== "string" || id.length === 0) {
    return NextResponse.json({ error: "Missing scan id" }, { status: 400 });
  }
  const stopping = cancelScanActivity(id);
  return NextResponse.json({ stopping }, { status: stopping ? 200 : 404 });
}
