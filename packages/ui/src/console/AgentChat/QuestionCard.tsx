import { AskAnswers } from "../ask-answers";
import type { AskedQuestion } from "../ask-questions";
import type { QuestionCall } from "../chat-calls";
import { Markdown } from "./Markdown";
import { QuestionOption } from "./QuestionOption";

/** What one question card shows. */
export interface QuestionCardProps {
  /** The question, its header and its choices. */
  question: AskedQuestion;
  /** The answer from the call's result, or null before there is one. */
  answer: string | null;
  /** Where the call stands. */
  state: QuestionCall["state"];
}

/** The line under the choices: what happened, or that it waits. */
function note(state: QuestionCall["state"]): string | null {
  if (state === "declined")
    return "Not answered. The question was turned down in the terminal.";
  if (state === "unread") return "No answer was read.";
  return state === "waiting" ? "Waiting for an answer in the terminal." : null;
}

/**
 * One question an agent asks with AskUserQuestion, drawn as a card as
 * the terminal draws it: the header in a chip, the question in Markdown,
 * and each choice with its label in bold and what it means under it. The
 * recommended choice carries a Recommended mark, read from the
 * "(Recommended)" at the end of its label. Once answered, the answer
 * shows under the card, the choice taken is marked Chosen, and the rest
 * are dimmed to the secondary text colour, 8.9:1 on the ground. While
 * the terminal waits on the call, the chat shows the answer form in
 * place of these cards; a card that waits has an amber edge, the colour
 * of everything that needs you.
 */
export function QuestionCard({ question, answer, state }: QuestionCardProps) {
  const line = note(state);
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
            />
          </li>
        ))}
      </ul>
      {state === "answered" && answer !== null ? (
        <p className="console-chat-ask-answer">
          <span className="console-chat-ask-answer-label">
            {own ? "Answered in own words" : "Answer"}
          </span>{" "}
          {answer}
        </p>
      ) : null}
      {line ? <p className="console-note">{line}</p> : null}
    </section>
  );
}
