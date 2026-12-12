import { getDatabase } from "@/lib/db/client";

/**
 * Monthly cap on Brave Search requests made by this app.
 *
 * The same Brave key can be shared with other tools (the UXDL marketing Worker
 * uses it with its own cap of 600). Brave's free credit is reported to cover
 * about 1,000 requests a month and Brave does not report a monthly count back,
 * so each tool counts and caps its own requests: 250 here + 600 there = 850,
 * leaving room to spare. Set JST_BRAVE_MONTHLY_CAP to a whole number to change it.
 */
export const BRAVE_MONTHLY_CAP_DEFAULT = 250;
/** Share of the cap at which the app starts warning on every page. */
export const BRAVE_WARN_SHARE = 0.8;

export type BraveCaller = "compensation" | "posting_resolver" | "source_discovery";

export const BRAVE_CALLER_LABELS: Record<BraveCaller, string> = {
  compensation: "Salary research",
  posting_resolver: "Find the posting",
  source_discovery: "Search for companies",
};

export class BraveCapReachedError extends Error {
  readonly code = "brave_cap_reached";
  constructor(message: string) {
    super(message);
    this.name = "BraveCapReachedError";
  }
}

export function braveMonthlyCap(): number {
  const raw = process.env.JST_BRAVE_MONTHLY_CAP;
  const n = Number(raw);
  return raw !== undefined && raw !== "" && Number.isInteger(n) && n >= 0 ? n : BRAVE_MONTHLY_CAP_DEFAULT;
}

const period = (now: Date) => now.toISOString().slice(0, 7);

export type BraveUsage = {
  period: string;
  used: number;
  cap: number;
  left: number;
  nearCap: boolean;
  capReached: boolean;
};

export function getBraveUsage(now = new Date()): BraveUsage {
  const cap = braveMonthlyCap();
  const row = getDatabase()
    .prepare("select coalesce(sum(calls), 0) as n from brave_usage where period = ?")
    .get(period(now)) as { n: number };
  const used = Number(row?.n ?? 0);
  return {
    period: period(now),
    used,
    cap,
    left: Math.max(0, cap - used),
    nearCap: used >= cap * BRAVE_WARN_SHARE,
    capReached: used >= cap,
  };
}

/**
 * Count one Brave request before it is sent, or refuse it. Throws
 * BraveCapReachedError when this month's cap is used up, and also when the count
 * cannot be read: with no count, no request is made, so the cap can never be
 * passed by accident.
 */
export function reserveBraveRequest(caller: BraveCaller, now = new Date()): void {
  try {
    const db = getDatabase();
    const take = db.transaction(() => {
      const usage = getBraveUsage(now);
      if (usage.capReached) return usage;
      db.prepare(
        `insert into brave_usage (period, caller, calls, updated_at) values (?, ?, 1, ?)
         on conflict (period, caller) do update set calls = calls + 1, updated_at = excluded.updated_at`,
      ).run(usage.period, caller, now.toISOString());
      return null;
    });
    const refused = take();
    if (refused) {
      throw new BraveCapReachedError(
        `Brave Search is paused: this month's limit of ${refused.cap} searches is used up. It starts again on the 1st.`,
      );
    }
  } catch (error) {
    if (error instanceof BraveCapReachedError) throw error;
    throw new BraveCapReachedError("Brave Search is paused: this month's search count could not be read, so no search was sent.");
  }
}

export function isBraveCapReached(error: unknown): error is BraveCapReachedError {
  return error instanceof BraveCapReachedError;
}
