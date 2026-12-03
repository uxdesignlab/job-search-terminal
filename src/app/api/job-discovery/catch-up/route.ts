import { NextResponse } from "next/server";
import { getCatchUpStatus, stopCatchUp } from "@/lib/scanner/board-catch-up";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Status of the background check for boards a host refused during a scan. */
export async function GET() {
  return NextResponse.json(getCatchUpStatus());
}

/** Stop button: ends the background check and hands its unchecked boards back to the next scan. */
export async function DELETE() {
  const stopped = stopCatchUp();
  return NextResponse.json({ stopped, status: getCatchUpStatus() });
}
