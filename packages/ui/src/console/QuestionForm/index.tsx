import { useState } from "react";

import type { AskedQuestion } from "../ask-questions";
import { AskReplies, type AskReply } from "../ask-reply";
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
 * any mark, so the form reads as the card it replaces.
 */
export function QuestionForm({
  questions,
  other = "Other",
  label,
  pending = false,
  failed = null,
  onSend,
}: QuestionFormProps) {
  const [replies, setReplies] = useState(() => AskReplies.empty(questions));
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
              setReplies((now) => AskReplies.pick(now, questions, i, pick))
            }
            onWrite={(text) =>
              setReplies((now) => AskReplies.write(now, questions, i, text))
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
