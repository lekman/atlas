import { useId, useState } from "react";

import { AskQuestions } from "../ask-questions";
import type { AskReply } from "../ask-reply";
import type { QuestionCall } from "../chat-calls";
import type { HerdrAskForm } from "../herdr-ask-form";
import { QuestionForm } from "../QuestionForm";
import { QuestionCard } from "./QuestionCard";

/** How the chat answers what its terminal waits on: a question, or a permission prompt. */
export interface ChatAnswering {
  /** What the terminal waits on, as the host read it, and the form that answers it. */
  form: HerdrAskForm;
  /** Called with every question's answer, to answer it in the terminal. */
  onSend(replies: AskReply[]): unknown;
  /** An answer is on its way. */
  pending: boolean;
  /** Why the last answer did not go, or null. */
  failed: string | null;
  /** Names the prompt in QuestionDrafts, by terminal address and prompt, as Beam and the Map name it. */
  draft?: string;
}

/** What the permission prompt's answer form in the chat answers. */
export interface PermissionAnswerProps {
  /** The prompt, where its answer goes, and the name its draft is kept by. */
  answering: ChatAnswering;
}

/**
 * The permission prompt's answer form in the chat, under the tool call
 * that waits on it or at the end. It may move once the transcript shows
 * that call, so its unsent answer is kept by the answering's `draft`.
 */
export function PermissionAnswer({ answering }: PermissionAnswerProps) {
  return (
    <QuestionForm
      key={answering.form.waiting}
      draft={answering.draft}
      questions={answering.form.questions}
      other={answering.form.other}
      label="Answer the permission prompt"
      pending={answering.pending}
      failed={answering.failed}
      onSend={(replies) => void answering.onSend(replies)}
    />
  );
}

/** What an AskUserQuestion call in the chat shows. */
export interface QuestionCardsProps extends Pick<
  QuestionCall,
  "questions" | "answers" | "state" | "input"
> {
  /** Given when the terminal waits on a question: the call it waits on shows the answer form. */
  answering?: ChatAnswering | null;
}

/** Whether the terminal waits on this call: Herdr names its first question. */
function waitsOn(
  questions: QuestionCall["questions"],
  answering: ChatAnswering | null,
): boolean {
  if (answering?.form.mode !== "question") return false;
  const options = answering.form.questions[0]?.options ?? [];
  return (
    AskQuestions.waitingIndex(questions, {
      question: answering.form.waiting,
      options: options.map((o) => o.label),
    }) >= 0
  );
}

/**
 * An AskUserQuestion call: one card for each question it asks, and the
 * call's raw input behind Show input. While the terminal waits on the
 * call, the answer form takes the cards' place: every question of the
 * call in one form, answered in one go, as the terminal's own tabs take
 * them. The terminal names only the call's first question, so a call
 * whose first question matches is the one that waits.
 */
export function QuestionCards({
  questions,
  answers,
  state,
  input,
  answering = null,
}: QuestionCardsProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="console-chat-asks">
      {state === "waiting" && answering && waitsOn(questions, answering) ? (
        <QuestionForm
          key={answering.form.waiting}
          draft={answering.draft}
          questions={questions}
          label="Answer the question"
          pending={answering.pending}
          failed={answering.failed}
          onSend={(replies) => void answering.onSend(replies)}
        />
      ) : (
        questions.map((question, i) => (
          <QuestionCard
            key={`${i}:${question.question}`}
            question={question}
            answer={answers[i] ?? null}
            state={state}
          />
        ))
      )}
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
