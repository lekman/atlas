// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { useState } from "react";

import type { AskedQuestion } from "../ask-questions";
import { AskReplies, type AskReply } from "../ask-reply";
import { QuestionDrafts } from "../question-drafts";
import { QuestionField } from "./QuestionField";

/** What the answer form asks, and where its answer goes. */
export interface QuestionFormProps {
  /** The questions to answer; Send answers all of them in one go. */
  questions: readonly AskedQuestion[];
  /** The label of the row for the person's own words, or null for a prompt that takes none. */
  other?: string | null;
  /** The form's accessible name, such as "Answer Halcyon". */
  label: string;
  /** An answer is on its way, so the form waits. */
  pending?: boolean;
  /** Why the last answer did not go, or null. */
  failed?: string | null;
  /** Called with every question's answer when Send is pressed. */
  onSend(replies: AskReply[]): void;
  /** Names the prompt (see `QuestionDrafts.name`), so a form that remounts gets its unsent answer back. */
  draft?: string;
}

/**
 * The one answer form for a question an agent waits on, used in the
 * Terminal view, in Beam and on the Map. Each choice is a row: a click
 * anywhere on it, or on its box on the right, picks it. A single-select
 * question takes one pick, a multi-select one any, and every question
 * has a row for the person's own words, as the terminal's Other row
 * does. A permission prompt is one single-select question whose rows are
 * the prompt's own, with the row for own words only where the prompt
 * has one. Send answers every question of the call in one go, once each
 * has a pick or words. The rows reuse the chat card's chip and Choose
 * any mark, so the form reads as the card it replaces. The unsent answer
 * is kept in QuestionDrafts under `draft`, through Send too, since the
 * answer may not go; it starts again empty when the questions change.
 */
export function QuestionForm({
  questions,
  other = "Other",
  label,
  pending = false,
  failed = null,
  onSend,
  draft,
}: QuestionFormProps) {
  const shape = QuestionDrafts.shape(questions);
  const [held, setHeld] = useState(() => ({
    shape,
    replies: QuestionDrafts.get(draft, questions),
  }));
  const replies =
    held.shape === shape ? held.replies : QuestionDrafts.get(draft, questions);
  const change = (next: AskReply[]) => {
    QuestionDrafts.put(draft, questions, next);
    setHeld({ shape, replies: next });
  };
  const ready = AskReplies.ready(replies) && !pending;
  return (
    <form
      className="console-question-form"
      aria-label={label}
      aria-busy={pending || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSend(AskReplies.sent(replies));
      }}
    >
      <fieldset className="console-question-form-all" disabled={pending}>
        {questions.map((question, i) => (
          <QuestionField
            key={`${i}:${question.question}`}
            question={question}
            reply={
              replies[i] ?? {
                question: question.question,
                picks: [],
                other: "",
              }
            }
            other={other}
            onPick={(pick) =>
              change(AskReplies.pick(replies, questions, i, pick))
            }
            onWrite={(text) =>
              change(AskReplies.write(replies, questions, i, text))
            }
          />
        ))}
      </fieldset>
      <div className="console-question-form-actions">
        <button
          type="submit"
          className="console-primary"
          aria-disabled={!ready || undefined}
        >
          {pending ? "Sending…" : "Send"}
        </button>
        {questions.length > 1 ? (
          <span className="console-note">
            Send answers all {questions.length} questions at once.
          </span>
        ) : null}
      </div>
      {failed ? (
        <p className="console-note console-chat-ask-failed" role="alert">
          {failed}
        </p>
      ) : null}
    </form>
  );
}
