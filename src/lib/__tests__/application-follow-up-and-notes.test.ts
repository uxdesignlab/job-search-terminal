import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addDaysIso,
  daysOverdue,
  followUpState,
  isFollowUpDue,
  isFollowUpOverdue,
} from "@/lib/applications/follow-up";

let directory: string;
let client: typeof import("@/lib/db/client");
let q: typeof import("@/lib/db/queries");
const id = "follow-up-test";

beforeEach(async () => {
  vi.resetModules();
  directory = mkdtempSync(path.join(os.tmpdir(), "jst-follow-up-test-"));
  process.env.JST_DATABASE_PATH = path.join(directory, "test.sqlite");
  client = await import("@/lib/db/client");
  q = await import("@/lib/db/queries");
  q.insertScannedJobs([
    { id, company: "Acme", title: "Design Director", url: "https://example.com/jobs/1", source: "greenhouse-api", location: "Remote", datePosted: null, firstSeenDate: "2026-12-01" },
  ]);
});

afterEach(() => {
  client.closeDatabase();
  delete process.env.JST_DATABASE_PATH;
  rmSync(directory, { recursive: true, force: true });
});

function appliedOn(date: string) {
  q.updateApplicationStatus({ jobId: id, status: "Applied" });
  client.getDatabase().prepare("update applications set applied_date = ? where job_id = ?").run(date, id);
}

describe("follow-up helpers", () => {
  it("agree on overdue, due today and upcoming, and ignore closed applications", () => {
    expect(followUpState("2026-12-01", "Applied", "2026-12-09")).toBe("overdue");
    expect(followUpState("2026-12-09", "Applied", "2026-12-09")).toBe("today");
    expect(followUpState("2026-12-20", "Applied", "2026-12-09")).toBe("upcoming");
    expect(followUpState("", "Applied", "2026-12-09")).toBe("none");
    expect(followUpState("2026-12-01", "Rejected", "2026-12-09")).toBe("none");
    expect(isFollowUpOverdue("2026-12-09", "Applied", "2026-12-09")).toBe(false);
    expect(isFollowUpDue("2026-12-09", "Applied", "2026-12-09")).toBe(true);
    expect(daysOverdue("2026-12-01", "2026-12-09")).toBe(8);
    expect(addDaysIso("2026-12-28", 7)).toBe("2027-01-04");
  });
});

describe("acting on a follow-up", () => {
  it("saving a follow-up keeps the status — it used to force 'Follow-up needed'", () => {
    q.updateApplicationStatus({ jobId: id, status: "Recruiter responded" });
    q.setApplicationFollowUp(id, { followUpDate: "2026-12-01", notes: "Ask about timeline" });

    const application = q.getApplicationByJobId(id)!;
    expect(application.status).toBe("Recruiter responded");
    expect(application.followUpDate).toBe("2026-12-01");
    expect(application.notes).toBe("Ask about timeline");
  });

  it("an empty date clears the follow-up instead of keeping the old one", () => {
    q.setApplicationFollowUp(id, { followUpDate: "2026-12-01", notes: "" });
    q.setApplicationFollowUp(id, { followUpDate: "", notes: "" });
    expect(q.getApplicationByJobId(id)!.followUpDate).toBe("");
  });

  it("works for a job that has no application row yet", () => {
    q.setApplicationFollowUp(id, { followUpDate: "2026-12-01", notes: "" });
    expect(q.getApplicationByJobId(id)!.followUpDate).toBe("2026-12-01");
    expect(q.getApplicationByJobId(id)!.status).toBe("Found");
  });

  it("mark done clears the date and plan, keeps applied date, and logs what happened", () => {
    appliedOn("2026-11-20");
    q.setApplicationFollowUp(id, { followUpDate: "2026-12-01", notes: "Email the recruiter" });
    q.completeApplicationFollowUp(id, { outcome: "They said next week." });

    const application = q.getApplicationByJobId(id)!;
    expect(application.followUpDate).toBe("");
    expect(application.notes).toBe("");
    expect(application.status).toBe("Applied");
    expect(application.appliedDate).toBe("2026-11-20");

    const [entry] = q.getApplicationNotes(id);
    expect(entry.kind).toBe("follow-up");
    expect(entry.body).toContain("was due 2026-12-01");
    expect(entry.body).toContain("Plan: Email the recruiter");
    expect(entry.body).toContain("They said next week.");
  });

  it("mark done can schedule the next follow-up", () => {
    q.setApplicationFollowUp(id, { followUpDate: "2026-12-01", notes: "" });
    q.completeApplicationFollowUp(id, { nextFollowUpDate: "2026-12-16" });
    expect(q.getApplicationByJobId(id)!.followUpDate).toBe("2026-12-16");
  });

  it("mark done moves 'Follow-up needed' back to 'Applied' without resetting the applied date", () => {
    appliedOn("2026-11-20");
    q.updateApplicationStatus({ jobId: id, status: "Follow-up needed", followUpDate: "2026-12-01" });
    q.completeApplicationFollowUp(id);

    const application = q.getApplicationByJobId(id)!;
    expect(application.status).toBe("Applied");
    expect(application.appliedDate).toBe("2026-11-20");
    expect(q.getJobById(id)!.status).toBe("Applied");
  });

  it("mark done leaves every other status alone", () => {
    q.updateApplicationStatus({ jobId: id, status: "Interviewing", followUpDate: "2026-12-01" });
    q.completeApplicationFollowUp(id);
    expect(q.getApplicationByJobId(id)!.status).toBe("Interviewing");
  });

  it("Done and Snooze still work on an application whose job no longer exists", () => {
    client.getDatabase()
      .prepare(
        `insert into applications (id, job_id, company, role, status, applied_date, follow_up_date, notes, contact, response_status, fit_score)
         values ('application-external', 'external-1', 'Globex', 'Lead Designer', 'Applied', '2026-11-01', '2026-12-01', '', '', 'Applied', 0)`
      )
      .run();
    q.rescheduleApplicationFollowUp("external-1", "2026-12-20");
    expect(q.getApplicationByJobId("external-1")!.followUpDate).toBe("2026-12-20");
    q.completeApplicationFollowUp("external-1");
    expect(q.getApplicationByJobId("external-1")!.followUpDate).toBe("");
  });

  it("snooze moves only the date", () => {
    q.updateApplicationStatus({ jobId: id, status: "Recruiter responded" });
    q.setApplicationFollowUp(id, { followUpDate: "2026-12-01", notes: "Keep the plan" });
    q.rescheduleApplicationFollowUp(id, "2026-12-16");

    const application = q.getApplicationByJobId(id)!;
    expect(application.followUpDate).toBe("2026-12-16");
    expect(application.notes).toBe("Keep the plan");
    expect(application.status).toBe("Recruiter responded");
  });
});

describe("the notes log", () => {
  it("saves notes for a job with no application row, newest first", () => {
    q.addApplicationNote({ jobId: id, kind: "note", body: "Saw the role on a friend's post." });
    q.addApplicationNote({ jobId: id, kind: "answer", question: "Why us?", body: "Your design system work." });

    const notes = q.getApplicationNotes(id);
    expect(notes).toHaveLength(2);
    expect(notes[0]).toMatchObject({ kind: "answer", question: "Why us?", body: "Your design system work." });
    expect(notes[1]).toMatchObject({ kind: "note", question: "" });
  });

  it("edits and deletes an entry", () => {
    const note = q.addApplicationNote({ jobId: id, kind: "note", body: "First draft" });
    q.updateApplicationNote(note.id, { body: "Rewritten" });
    expect(q.getApplicationNotes(id)[0].body).toBe("Rewritten");

    q.deleteApplicationNote(note.id);
    expect(q.getApplicationNotes(id)).toHaveLength(0);
  });

  it("refuses an empty note", () => {
    expect(() => q.addApplicationNote({ jobId: id, kind: "note", body: "   " })).toThrow();
  });

  it("protects the job from automatic cleanup once a note is written", () => {
    q.addApplicationNote({ jobId: id, kind: "note", body: "Keep this one" });
    expect(q.getJobById(id)!.userActivityAt).toBeTruthy();
  });

  it("deleting the job removes its notes", () => {
    q.addApplicationNote({ jobId: id, kind: "note", body: "Gone with the job" });
    q.deleteJob(id);
    const count = client.getDatabase().prepare("select count(*) as n from application_notes where job_id = ?").get(id) as { n: number };
    expect(count.n).toBe(0);
  });
});
