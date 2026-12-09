"use server";

import { revalidatePath } from "next/cache";
import {
  completeApplicationFollowUp,
  rescheduleApplicationFollowUp,
  updateApplicationNotes,
  updateApplicationStatus
} from "@/lib/db/queries";
import { addDaysIso, todayIso } from "@/lib/applications/follow-up";
import { isApplicationStatus } from "@/lib/applications/status";

export async function moveApplicationAction(jobId: string, newStatus: string) {
  if (!isApplicationStatus(newStatus)) throw new Error(`Invalid status: ${newStatus}`);
  updateApplicationStatus({ jobId, status: newStatus });
  revalidatePath("/applications");
}

export async function closeApplicationAction(jobId: string, outcome: string, note: string) {
  const parts: string[] = [];
  if (outcome && outcome !== "Rejected") parts.push(`Outcome: ${outcome}`);
  if (note.trim()) parts.push(note.trim());
  if (parts.length > 0) {
    updateApplicationNotes(jobId, parts.join("\n"));
  }
  revalidatePath("/applications");
}

/** "Done" on an overdue card or row: same as Mark done on the Apply tab, with no outcome text. */
export async function completeFollowUpAction(jobId: string) {
  completeApplicationFollowUp(jobId);
  revalidateFollowUpViews(jobId);
}

export async function snoozeFollowUpAction(jobId: string, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 60) throw new Error(`Unsupported snooze: ${days}`);
  rescheduleApplicationFollowUp(jobId, addDaysIso(todayIso(), days));
  revalidateFollowUpViews(jobId);
}

function revalidateFollowUpViews(jobId: string) {
  revalidatePath("/applications");
  revalidatePath("/dashboard");
  revalidatePath(`/jobs/${jobId}`);
}
