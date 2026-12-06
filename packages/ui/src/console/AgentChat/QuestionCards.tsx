import { useId, useState } from "react";

import { AskQuestions, type WaitingQuestion } from "../ask-questions";
import type { QuestionCall } from "../chat-calls";
import { type ChatAnswer, QuestionCard } from "./QuestionCard";

/** How the chat answers the question its terminal waits on. */
export interface ChatAnswering {
  /** The question the terminal waits on, as Herdr reports it. */
  waiting: WaitingQuestion;
  /** Called with the answer, to answer the question in the terminal. */
  onAnswer(answer: ChatAnswer): unknown;
  /** An answer is on its way. */
  pending: boolean;
  /** Why the last answer did not go, or null. */
  failed: string | null;
}

/** What an AskUserQuestion call in the chat shows. */
export interface QuestionCardsProps extends Pick<
  QuestionCall,
  "questions" | "answers" | "state" | "input"
> {
  /** Given when the terminal waits on a question: the card for that question answers it. */
  answering?: ChatAnswering | null;
}

/**
 * An AskUserQuestion call: one card for each question it asks, and the
 * call's raw input behind Show input. While the call waits, the card for
 * the question the terminal waits on (`AskQuestions.waitingIndex`) answers
 * it; in a call of several questions the terminal asks one at a time,
 * so only one card answers at once. A failed answer shows only on the
 * card it came from.
 */
export function QuestionCards({
  questions,
  answers,
  state,
  input,
  answering = null,
}: QuestionCardsProps) {
  const [open, setOpen] = useState(false);
  // The card an answer was last sent from, so a failure shows on that card only.
  const [tried, setTried] = useState<number | null>(null);
  const id = useId();
  const waitsOn =
    state === "waiting" && answering
      ? AskQuestions.waitingIndex(questions, answering.waiting)
      : -1;
  return (
    <div className="console-chat-asks">
      {questions.map((question, i) => (
        <QuestionCard
          key={`${i}:${question.question}`}
          question={question}
          answer={answers[i] ?? null}
          state={state}
          {...(i === waitsOn && answering
            ? {
                onAnswer: (answer: ChatAnswer) => {
                  setTried(i);
                  answering.onAnswer(answer);
                },
                pending: answering.pending,
                failed: tried === i ? answering.failed : null,
              }
            : {})}
        />
      ))}
      <button
        type="button"
        className="console-chat-fold-line console-chat-ask-input"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        Show input
      </button>
      {open ? (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide box must be reachable by keyboard to scroll it.
        <pre className="console-chat-tool-text" id={id} tabIndex={0}>
          {input}
        </pre>
      ) : null}
    </div>
  );
}
