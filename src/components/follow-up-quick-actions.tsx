"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { completeFollowUpAction, snoozeFollowUpAction } from "@/app/applications/actions";
import { cn } from "@/lib/utils";

type Props = {
  jobId: string;
  /** Names the application in each button's accessible label, since a page shows many of them. */
  label: string;
  className?: string;
};

const buttonClass =
  "inline-flex min-h-8 items-center rounded-control border border-control bg-panel px-2.5 text-xs font-medium text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-55";

/**
 * Done / Snooze for a due follow-up, on the Applications table and kanban cards.
 * Stops pointer and key events from reaching a draggable card, so pressing a
 * button never starts a drag.
 */
export function FollowUpQuickActions({ jobId, label, className }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function run(work: () => Promise<void>) {
    setError(false);
    startTransition(async () => {
      try {
        await work();
        router.refresh();
      } catch {
        setError(true);
      }
    });
  }

  return (
    <div
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      onKeyDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        aria-label={`Mark follow-up done: ${label}`}
        className={buttonClass}
        disabled={isPending}
        onClick={() => run(() => completeFollowUpAction(jobId))}
        type="button"
      >
        Done
      </button>
      <button
        aria-label={`Snooze follow-up one week: ${label}`}
        className={buttonClass}
        disabled={isPending}
        onClick={() => run(() => snoozeFollowUpAction(jobId, 7))}
        type="button"
      >
        Snooze 1 week
      </button>
      {error ? (
        <span className="text-xs text-danger" role="alert">
          Couldn&apos;t save. Try again.
        </span>
      ) : null}
    </div>
  );
}
