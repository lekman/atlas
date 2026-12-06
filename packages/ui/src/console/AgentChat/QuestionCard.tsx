import { AskAnswers } from "../ask-answers";
import type { AskedQuestion } from "../ask-questions";
import type { QuestionCall } from "../chat-calls";
import { Markdown } from "./Markdown";
import { OwnAnswer } from "./OwnAnswer";
import { QuestionOption } from "./QuestionOption";

/** An answer for the terminal: a choice by its label, or the person's own words. */
export interface ChatAnswer {
  choice?: string;
  text?: string;
}

/** What one question card shows and does. */
export interface QuestionCardProps {
  /** The question, its header and its choices. */
  question: AskedQuestion;
  /** The answer from the call's result, or null before there is one. */
  answer: string | null;
  /** Where the call stands. */
  state: QuestionCall["state"];
  /** Given when the terminal waits on this question: its choices become buttons that answer it. */
  onAnswer?: ((answer: ChatAnswer) => void) | undefined;
  /** An answer is on its way, so the buttons wait. */
  pending?: boolean;
  /** Why the last answer from this card did not go. */
  failed?: string | null;
}

/** The line under the choices: what to do, or what happened. */
function note(
  question: AskedQuestion,
  state: QuestionCall["state"],
  answerable: boolean,
): string | null {
  if (state === "declined")
    return "Not answered. The question was turned down in the terminal.";
  if (state === "unread") return "No answer was read.";
  if (state !== "waiting") return null;
  if (answerable && question.multiSelect)
    return "This question takes several answers. Answer it in the terminal.";
  return answerable ? null : "Waiting for an answer in the terminal.";
}

/**
 * One question an agent asks with AskUserQuestion, drawn as a card as
 * the terminal draws it: the header in a chip, the question in Markdown,
 * and each choice with its label in bold and what it means under it. The
 * recommended choice carries a Recommended mark, read from the
 * "(Recommended)" at the end of its label. While the terminal waits on
 * the question, the choices are buttons that answer it there, with a box
 * for an answer in the person's own words; once answered, the answer
 * shows under the card, the choice taken is marked Chosen, and the rest
 * are dimmed to the secondary text colour, 8.9:1 on the ground. The card
 * that waits has an amber edge, the colour of everything that needs you.
 */
export function QuestionCard({
  question,
  answer,
  state,
  onAnswer,
  pending = false,
  failed = null,
}: QuestionCardProps) {
  const buttons = state === "waiting" && onAnswer && !question.multiSelect;
  const line = note(question, state, onAnswer !== undefined);
  const picked = AskAnswers.picks(question, answer);
  const own = AskAnswers.ownWords(question, answer, picked);
  return (
    <section
      className="console-chat-ask"
      data-state={state}
      aria-label={
        question.header ? `Question · ${question.header}` : "Question"
      }
    >
      <p className="console-chat-ask-head">
        {question.header ? (
          <span className="console-chat-ask-chip">{question.header}</span>
        ) : null}
        {question.multiSelect ? (
          <span className="console-chat-ask-kind">Choose any</span>
        ) : null}
      </p>
      <Markdown text={question.question} />
      <ul className="console-chat-ask-options">
        {question.options.map((option) => (
          <li key={option.label}>
            <QuestionOption
              option={option}
              chosen={picked.includes(option.label)}
              answered={state === "answered"}
              {...(buttons
                ? { onPick: () => onAnswer({ choice: option.label }), pending }
                : {})}
            />
          </li>
        ))}
      </ul>
      {buttons ? (
        <OwnAnswer pending={pending} onAnswer={(text) => onAnswer({ text })} />
      ) : null}
      {state === "answered" && answer !== null ? (
        <p className="console-chat-ask-answer">
          <span className="console-chat-ask-answer-label">
            {own ? "Answered in own words" : "Answer"}
          </span>{" "}
          {answer}
        </p>
      ) : null}
      {pending ? <p className="console-note">Sending the answer…</p> : null}
      {failed ? (
        <p className="console-note console-chat-ask-failed">{failed}</p>
      ) : null}
      {line ? <p className="console-note">{line}</p> : null}
    </section>
  );
}
