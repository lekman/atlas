import { useId } from "react";

import { formatAgo } from "../../sidebar/format";
import type { WaitingItem } from "../../sidebar/waiting/model";
import type { AskReply } from "../ask-reply";
import type { HerdrAskForm } from "../herdr-ask-form";
import { QuestionDrafts } from "../question-drafts";
import { QuestionForm } from "../QuestionForm";

/** What the open Herdr ask shows in Beam, and where its answer goes. */
export interface HerdrAskDetailProps {
  /** The ask, as Beam lists it. */
  item: WaitingItem;
  /** The form for what the terminal waits on, from the host's detail. */
  form: HerdrAskForm;
  /** The client's name, or "Other". */
  clientName: string;
  /** An answer is on its way, so the form waits. */
  pending?: boolean;
  /** Why the last answer could not be sent, in words. */
  failed?: string | null;
  /** Called with every question's answer, to answer it in the terminal. */
  onSend(replies: AskReply[]): void;
  /** Copies the ask's reference. */
  onCopy?(): void;
  now: Date;
}

/**
 * A Herdr terminal's question or permission prompt, open in Beam: who
 * asks and where, a line on where the answer goes, and the answer form
 * the Terminal view and the Map use too, so the same prompt is answered
 * the same way everywhere. A permission prompt shows its own rows, read
 * from the terminal's screen, and its row for telling Claude what to do
 * instead where it has one.
 */
export function HerdrAskDetail({
  item,
  form,
  clientName,
  pending = false,
  failed = null,
  onSend,
  onCopy,
  now,
}: HerdrAskDetailProps) {
  const name = useId();
  const from = item.worker ?? "An agent";
  const address = item.herdr?.address ?? "its terminal";
  const permission = form.mode === "permission";
  return (
    <article
      className="console-detail console-beam-detail"
      aria-labelledby={`${name}-title`}
    >
      <header className="console-detail-head">
        <h2 id={`${name}-title`}>{from} asks</h2>
      </header>
      <p className="console-beam-source">
        {[
          clientName,
          address,
          ...(item.since
            ? [`waiting ${formatAgo(new Date(item.since), now)}`]
            : []),
        ].join(" · ")}
      </p>
      <div className="console-herdr-wait" role="note">
        <p className="console-herdr-reason">
          {permission ? "Permission prompt" : "Question"}
        </p>
        <p className="console-note">
          {permission
            ? `It waits on a permission prompt. Your answer picks that row in ${address}.`
            : `It paused mid-turn. Your answer goes into its prompt in ${address}.`}
        </p>
      </div>
      <QuestionForm
        key={form.waiting}
        draft={QuestionDrafts.name(item.herdr?.address, form.waiting)}
        questions={form.questions}
        other={form.other}
        label={`Answer ${from}`}
        pending={pending}
        failed={failed}
        onSend={onSend}
      />
      {onCopy ? (
        <div className="console-detail-actions console-beam-actions">
          <button type="button" className="console-secondary" onClick={onCopy}>
            Copy reference
          </button>
        </div>
      ) : null}
    </article>
  );
}
