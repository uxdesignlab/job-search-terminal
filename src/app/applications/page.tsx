import type { ApplicationTableRow } from "@/components/applications-table";
import { ApplicationsView } from "@/components/applications-view";
import { Card, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { Shell } from "@/components/ui/shell";
import Link from "next/link";
import { FollowUpQuickActions } from "@/components/follow-up-quick-actions";
import { daysOverdue, isFollowUpOverdue, todayIso } from "@/lib/applications/follow-up";
import { getApplications, getFunnelStages, getJobById } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default function ApplicationsPage() {
  const applications = getApplications();
  const funnel = getFunnelStages();
  const today = todayIso();
  const overdue = applications
    .filter((a) => isFollowUpOverdue(a.followUpDate, a.status, today))
    .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  const applicationRows: ApplicationTableRow[] = applications.map((a) => ({
    ...a,
    jobExists: Boolean(getJobById(a.jobId)),
  }));

  return (
    <Shell activeItem="Applications">
      {/* minmax(0, 1fr): an auto track grows to fit its widest content, so one long
          role title on the board would otherwise push the whole page past the shell. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <PageHeader
          description="Application funnel, follow-up visibility, and tracked application states."
          eyebrow="Application dashboard"
          title="Applications"
        />

        {overdue.length > 0 && (
          <section
            aria-labelledby="overdue-follow-ups-heading"
            className="grid gap-3 rounded-panel border border-warning/40 bg-warning/10 px-4 py-3"
          >
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 text-warning">⚠</span>
              <p className="text-sm text-ink">
                <span className="font-semibold" id="overdue-follow-ups-heading">
                  {overdue.length} follow-up{overdue.length !== 1 ? "s" : ""} overdue.
                </span>{" "}
                Press <span className="font-medium">Done</span> once you have followed up, or{" "}
                <span className="font-medium">Snooze 1 week</span> to check back later. To write down what happened,
                open the job and use its Apply tab.
              </p>
            </div>
            <ul className="grid gap-2 pl-7">
              {overdue.map((application) => {
                const days = daysOverdue(application.followUpDate, today);
                const label = `${application.role} at ${application.company}`;
                return (
                  <li className="flex flex-wrap items-center justify-between gap-2" key={application.id}>
                    <span className="min-w-0 text-sm text-ink">
                      {getJobById(application.jobId) ? (
                        <Link
                          className="font-medium text-accent hover:underline"
                          href={`/jobs/${application.jobId}?tab=apply`}
                        >
                          {application.role}
                        </Link>
                      ) : (
                        <span className="font-medium">{application.role}</span>
                      )}
                      <span className="text-muted"> · {application.company} · {days} day{days !== 1 ? "s" : ""} late</span>
                    </span>
                    <FollowUpQuickActions jobId={application.jobId} label={label} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section aria-label="Application funnel" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {funnel
            .filter((s) => s.value > 0)
            .slice(0, 8)
            .map((stage) => (
              <StatCard detail="Current" key={stage.label} label={stage.label} value={String(stage.value)} />
            ))}
        </section>

        <Card>
          {applications.length > 0 ? (
            <ApplicationsView rows={applicationRows} todayIso={today} />
          ) : (
            <>
              <CardHeader>
                <CardTitle>Tracked applications</CardTitle>
                <CardDescription>Current status, follow-up timing, and fit for active opportunities.</CardDescription>
              </CardHeader>
              <EmptyState
                description="Mark a job as applied or add a follow-up from a job detail page to start the tracker."
                title="No tracked applications yet"
              />
            </>
          )}
        </Card>
      </div>
    </Shell>
  );
}
