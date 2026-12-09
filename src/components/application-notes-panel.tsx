"use client";

import { useState } from "react";
import { Badge, Card, CardDescription, CardHeader, CardTitle, Input, Select, SubmitButton, Textarea } from "@/components/ui";
import type { ApplicationNoteKind, ApplicationNoteRecord } from "@/lib/db/types";

type FormAction = (formData: FormData) => Promise<void>;

export type ApplicationNoteActions = {
  add: FormAction;
  update: FormAction;
  remove: FormAction;
};

type Props = {
  actions: ApplicationNoteActions;
  notes: ApplicationNoteRecord[];
};

const KIND_LABELS: Record<ApplicationNoteKind, string> = {
  note: "Note",
  answer: "My answer",
  "follow-up": "Follow-up done",
};

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/** Kind + optional question + text. Shared by the add form and each entry's edit form. */
function NoteFields({ idPrefix, note }: { idPrefix: string; note?: ApplicationNoteRecord }) {
  const [kind, setKind] = useState<ApplicationNoteKind>(note?.kind ?? "note");

  return (
    <>
      {kind === "follow-up" ? (
        <input name="kind" type="hidden" value="follow-up" />
      ) : (
        <Select
          id={`${idPrefix}-kind`}
          label="Type"
          name="kind"
          onChange={(event) => setKind(event.target.value as ApplicationNoteKind)}
          value={kind}
        >
          <option value="note">Note — something that happened, or to remember</option>
          <option value="answer">My answer — what I wrote on the application form</option>
        </Select>
      )}
      {kind === "answer" ? (
        <Input
          defaultValue={note?.question ?? ""}
          id={`${idPrefix}-question`}
          label="Question (optional)"
          name="question"
          placeholder="Why do you want to work here?"
        />
      ) : null}
      <Textarea
        defaultValue={note?.body ?? ""}
        id={`${idPrefix}-body`}
        label={kind === "answer" ? "Your answer" : "Note"}
        name="body"
        required
      />
    </>
  );
}

function NoteEntry({ actions, note }: { actions: ApplicationNoteActions; note: ApplicationNoteRecord }) {
  const [editing, setEditing] = useState(false);
  const edited = note.updatedAt !== note.createdAt;

  if (editing) {
    return (
      <li className="rounded-control border border-border bg-surface px-3 py-3">
        <form
          action={async (formData) => {
            await actions.update(formData);
            setEditing(false);
          }}
          className="grid gap-3"
        >
          <input name="noteId" type="hidden" value={note.id} />
          <NoteFields idPrefix={`note-${note.id}`} note={note} />
          <div className="flex flex-wrap gap-2">
            <SubmitButton label="Save changes" pendingLabel="Saving…" />
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-control border border-transparent px-4 py-2 text-sm font-medium text-muted hover:bg-panel hover:text-ink"
              onClick={() => setEditing(false)}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="rounded-control border border-border bg-surface px-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={note.kind === "follow-up" ? "success" : "neutral"}>{KIND_LABELS[note.kind]}</Badge>
          <time className="text-xs text-muted" dateTime={note.createdAt}>
            {formatWhen(note.createdAt)}
            {edited ? " · edited" : ""}
          </time>
        </div>
        <div className="flex gap-1">
          <button
            aria-label={`Edit ${KIND_LABELS[note.kind].toLowerCase()} from ${formatWhen(note.createdAt)}`}
            className="rounded-control px-2 py-1 text-xs font-medium text-muted hover:bg-panel hover:text-ink"
            onClick={() => setEditing(true)}
            type="button"
          >
            Edit
          </button>
          <form
            action={actions.remove}
            onSubmit={(event) => {
              if (!window.confirm("Delete this note? It cannot be recovered.")) event.preventDefault();
            }}
          >
            <input name="noteId" type="hidden" value={note.id} />
            <button
              aria-label={`Delete ${KIND_LABELS[note.kind].toLowerCase()} from ${formatWhen(note.createdAt)}`}
              className="rounded-control px-2 py-1 text-xs font-medium text-danger hover:bg-danger/10"
              type="submit"
            >
              Delete
            </button>
          </form>
        </div>
      </div>
      {note.question ? <p className="mt-2 text-sm font-semibold text-ink">{note.question}</p> : null}
      <p className="mt-2 text-sm leading-6 text-ink whitespace-pre-wrap">{note.body}</p>
    </li>
  );
}

export function ApplicationNotesPanel({ actions, notes }: Props) {
  // Remounting the add form after a save clears it, including the Type choice.
  const [formKey, setFormKey] = useState(0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notes</CardTitle>
        <CardDescription>
          A dated record for this job: what happened, who you spoke to, and the answers you gave on the application
          form. Private — stays on this computer and is never sent to an AI provider.
        </CardDescription>
      </CardHeader>
      <div className="grid gap-4">
        <form
          action={async (formData) => {
            await actions.add(formData);
            setFormKey((key) => key + 1);
          }}
          className="grid gap-3"
          key={formKey}
        >
          <NoteFields idPrefix={`new-note-${formKey}`} />
          <div>
            <SubmitButton label="Add note" pendingLabel="Saving…" savedLabel="Added" variant="secondary" />
          </div>
        </form>

        {notes.length > 0 ? (
          <ol aria-label="Notes for this job, newest first" className="grid gap-3">
            {notes.map((note) => (
              <NoteEntry actions={actions} key={`${note.id}-${note.updatedAt}`} note={note} />
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">No notes yet.</p>
        )}
      </div>
    </Card>
  );
}
