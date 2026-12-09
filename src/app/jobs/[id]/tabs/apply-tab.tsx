import { ApplicationNotesPanel, type ApplicationNoteActions } from "@/components/application-notes-panel";
import { ApplicationQuestionsForm } from "@/components/application-questions-form";
import { CopyAnswerButton } from "@/components/copy-answer-button";
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ExternalLinkButton,
  Input,
  LinkButton,
  SubmitButton,
  Textarea,
} from "@/components/ui";
import { daysOverdue, followUpState } from "@/lib/applications/follow-up";
import { formatDisplayDate } from "@/lib/dates";
import type {
  ApplicationAnswerDraftRecord,
  ApplicationNoteRecord,
  ApplicationRecord,
  JobRecord,
} from "@/lib/db/types";
import type { TabHref } from "./types";

type FormAction = (formData: FormData) => Promise<void>;

export type FollowUpActions = {
  save: FormAction;
  complete: FormAction;
  snooze: FormAction;
  clear: () => Promise<void>;
};

type Props = {
  answerDrafts: ApplicationAnswerDraftRecord[];
  application: ApplicationRecord | undefined;
  followUpActions: FollowUpActions;
  id: string;
  job: JobRecord;
  noteActions: ApplicationNoteActions;
  notes: ApplicationNoteRecord[];
  resolvedPosting: boolean;
  tabHref: TabHref;
  todayIso: string;
};

const SNOOZE_CHOICES = [
  { days: 3, label: "3 days" },
  { days: 7, label: "1 week" },
  { days: 14, label: "2 weeks" },
];

/** Display a stored YYYY-MM-DD as a calendar date, without a timezone shifting it a day. */
function displayDay(isoDate: string) {
  return formatDisplayDate(`${isoDate}T12:00:00`);
}

function FollowUpStatusLine({ date, state, todayIso }: { date: string; state: ReturnType<typeof followUpState>; todayIso: string }) {
  if (state === "overdue") {
    const days = daysOverdue(date, todayIso);
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink" role="status">
        <Badge tone="warning">Overdue {days}d</Badge>
        <span>
          Was due {displayDay(date)}. Follow up, then mark it done — or move it to a later date.
        </span>
      </p>
    );
  }
  if (state === "today") {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink" role="status">
        <Badge tone="warning">Due today</Badge>
        <span>Follow up today, then mark it done.</span>
      </p>
    );
  }
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-ink" role="status">
      <Badge>Upcoming</Badge>
      <span>Next follow-up {displayDay(date)}.</span>
    </p>
  );
}

export function ApplyTab({
  answerDrafts,
  application,
  followUpActions,
  id,
  job,
  noteActions,
  notes,
  resolvedPosting,
  tabHref,
  todayIso,
}: Props) {
  const followUpDate = application?.followUpDate ?? "";
  const state = followUpState(followUpDate, application?.status ?? job.status, todayIso);
  // A follow-up on a closed application (Rejected, Offer, …) asks for nothing, but
  // it still exists, so it can still be removed.
  const hasFollowUp = Boolean(followUpDate);

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Follow-up */}
        <Card>
          <CardHeader>
            <CardTitle>Follow-up</CardTitle>
            <CardDescription>
              Pick a day to check back, then mark it done once you have. Nothing is sent for you — you follow up yourself.
            </CardDescription>
          </CardHeader>
          <div className="grid gap-5">
            {hasFollowUp && state !== "none" ? (
              <div className="grid gap-4 rounded-control border border-border bg-surface px-3 py-3">
                <FollowUpStatusLine date={followUpDate} state={state} todayIso={todayIso} />
                {application?.notes ? (
                  <p className="text-sm text-ink whitespace-pre-wrap">
                    <span className="font-medium">Plan: </span>
                    {application.notes}
                  </p>
                ) : null}

                <form action={followUpActions.complete} className="grid gap-3">
                  <Textarea
                    className="min-h-16"
                    hint="Saved to Notes below, with the plan above."
                    id="follow-up-outcome"
                    label="What happened? (optional)"
                    name="outcome"
                    placeholder="Emailed the recruiter; they said the team decides next week."
                    rows={2}
                  />
                  <Input
                    hint="Leave empty if no further follow-up is needed."
                    id="follow-up-next"
                    label="Next follow-up (optional)"
                    min={todayIso}
                    name="nextFollowUpDate"
                    type="date"
                  />
                  <div>
                    <SubmitButton label="Mark done" pendingLabel="Saving…" savedLabel="Done" />
                  </div>
                </form>

                <div className="grid gap-2">
                  <p className="text-sm font-medium text-ink">Not yet? Move it to later</p>
                  <div className="flex flex-wrap gap-2">
                    {SNOOZE_CHOICES.map((choice) => (
                      <form action={followUpActions.snooze} key={choice.days}>
                        <input name="days" type="hidden" value={choice.days} />
                        <SubmitButton
                          label={`In ${choice.label}`}
                          pendingLabel="Moving…"
                          savedLabel="Moved"
                          variant="secondary"
                        />
                      </form>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <form action={followUpActions.save} className="grid gap-3">
              <Input
                defaultValue={followUpDate}
                hint={hasFollowUp ? "Change the date, or empty it to remove the follow-up." : "Set a date to check back after applying."}
                id="follow-up-date"
                key={`date-${followUpDate}`}
                label="Follow-up date"
                name="followUpDate"
                type="date"
              />
              <Textarea
                defaultValue={application?.notes ?? ""}
                hint="What you plan to do on that day. Kept until you mark the follow-up done."
                id="follow-up-plan"
                key={`plan-${followUpDate}-${application?.notes ?? ""}`}
                label="Follow-up plan"
                name="notes"
              />
              <div className="flex flex-wrap gap-2">
                <SubmitButton label="Save follow-up" pendingLabel="Saving…" variant="secondary" />
                {hasFollowUp ? (
                  <button
                    className="inline-flex min-h-11 items-center justify-center rounded-control border border-transparent px-4 py-2 text-sm font-medium text-muted hover:bg-panel hover:text-ink"
                    formAction={followUpActions.clear}
                    type="submit"
                  >
                    Remove follow-up
                  </button>
                ) : null}
              </div>
            </form>
          </div>
        </Card>

        {/* Quick links */}
        <div className="grid gap-4 content-start">
          <Card>
            <CardHeader>
              <CardTitle>Next actions</CardTitle>
            </CardHeader>
            <div className="grid gap-2">
              {resolvedPosting ? <ExternalLinkButton href={job.url}>Open job posting ↗</ExternalLinkButton> : null}
              <LinkButton href={`/jobs/${id}/research`} variant="secondary">Company research</LinkButton>
              <LinkButton href={tabHref("outreach")} variant="secondary">Find people</LinkButton>
            </div>
          </Card>
        </div>
      </div>

      <ApplicationNotesPanel actions={noteActions} notes={notes} />

      {/* Application assistant */}
      <Card>
        <CardHeader>
          <CardTitle>Application assistant</CardTitle>
          <CardDescription>Paste the questions from the application form and get AI-generated answers grounded in your resume and evaluation.</CardDescription>
        </CardHeader>
        <div className="grid gap-4">
          <ApplicationQuestionsForm jobId={id} />
          {answerDrafts.length > 0 ? (
            <ol className="grid gap-3">
              {answerDrafts.map((draft) => (
                <li className="rounded-control border border-border bg-surface px-3 py-3" key={draft.id}>
                  <p className="text-sm font-semibold text-ink">{draft.question}</p>
                  <p className="mt-2 text-sm leading-6 text-ink whitespace-pre-wrap">{draft.answer}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted font-mono">
                      {draft.modelUsed ? `${draft.modelUsed} · ${draft.providerUsed}` : draft.source}
                    </p>
                    <CopyAnswerButton answer={draft.answer} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">No drafts yet. Add your questions and click Prepare answers.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
