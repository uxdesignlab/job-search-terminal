import { localDateString } from "../dates";

/**
 * One definition of "is this follow-up due?", shared by the Applications banner,
 * table, kanban cards, the Apply tab and the Dashboard metric. They used to carry
 * three copies that disagreed (`<` vs `<=` today, four closed statuses vs one), so
 * marking a follow-up done could clear the card but leave the Dashboard counting it.
 */

/** Statuses where the user is finished waiting on anyone, so a follow-up date no longer asks for action. */
export const FOLLOW_UP_CLOSED_STATUSES = new Set(["Rejected", "Archived", "Skipped", "Offer"]);

export type FollowUpState = "none" | "overdue" | "today" | "upcoming";

export function followUpState(followUpDate: string, status: string, todayIso: string): FollowUpState {
  if (!followUpDate || FOLLOW_UP_CLOSED_STATUSES.has(status)) return "none";
  if (followUpDate < todayIso) return "overdue";
  if (followUpDate === todayIso) return "today";
  return "upcoming";
}

/** Past its date: what the Applications banner and "Overdue" badges count. */
export function isFollowUpOverdue(followUpDate: string, status: string, todayIso: string): boolean {
  return followUpState(followUpDate, status, todayIso) === "overdue";
}

/** On or past its date: what the Dashboard's "Follow-ups due" counts, and when quick actions appear. */
export function isFollowUpDue(followUpDate: string, status: string, todayIso: string): boolean {
  const state = followUpState(followUpDate, status, todayIso);
  return state === "overdue" || state === "today";
}

export function daysOverdue(followUpDate: string, todayIso: string): number {
  return Math.floor((Date.parse(todayIso) - Date.parse(followUpDate)) / 86_400_000);
}

/** `YYYY-MM-DD` plus whole days, in UTC so a date never shifts across a DST change. */
export function addDaysIso(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Today in the user's own timezone: a follow-up set for "today" must not turn overdue at 7 pm because UTC rolled over. */
export function todayIso(now = new Date()): string {
  return localDateString(now);
}

export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}
