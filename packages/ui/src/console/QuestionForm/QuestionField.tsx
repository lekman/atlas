import { useId } from "react";

import type { AskedQuestion } from "../ask-questions";
import { type AskReply, OTHER_MOST } from "../ask-reply";

/** What one question of the answer form shows, and how it reports a change. */
export interface QuestionFieldProps {
  /** The question, its header and its choices. */
  question: AskedQuestion;
  /** Its answer so far: the picks and the own words. */
  reply: AskReply;
  /** The label of the row for own words, or null for a prompt that takes none. */
  other: string | null;
  /** Called with the label of the row clicked. */
  onPick(label: string): void;
  /** Called with the own words as they change. */
  onWrite(text: string): void;
}

/** A question's text without Markdown's emphasis marks, for its legend. */
const plain = (text: string) => text.replace(/\*\*|__|`/g, "");

/**
 * One question of the answer form, as a group named by the question: its
 * header chip, Choose any for a multi-select question, then a row for
 * each choice with its box on the right, a radio button for one pick or
 * a checkbox for several, and the row for own words. A whole row is the
 * box's label, so a click anywhere on it picks it.
 */
export function QuestionField({
  question,
  reply,
  other,
  onPick,
  onWrite,
}: QuestionFieldProps) {
  const name = useId();
  const multi = question.multiSelect;
  return (
    <fieldset className="console-question-form-set">
      <legend className="console-question-form-legend">
        {question.header ? (
          <span className="console-chat-ask-chip">{question.header}</span>
        ) : null}
        {multi ? (
          <span className="console-chat-ask-kind">Choose any</span>
        ) : null}
        <span className="console-question-form-question">
          {plain(question.question)}
        </span>
      </legend>
      {question.options.map((option) => (
        <label key={option.label} className="console-question-form-row">
          <span className="console-question-form-text">
            <strong>
              {option.title}
              {option.recommended ? " (Recommended)" : ""}
            </strong>
            {option.description ? <em>{option.description}</em> : null}
          </span>
          <input
            type={multi ? "checkbox" : "radio"}
            name={name}
            checked={reply.picks.includes(option.label)}
            onChange={() => onPick(option.label)}
          />
        </label>
      ))}
      {other ? (
        <label className="console-question-form-other">
          <span>{other}</span>
          <input
            type="text"
            value={reply.other}
            maxLength={OTHER_MOST}
            placeholder="In your own words"
            onChange={(event) => onWrite(event.target.value)}
          />
        </label>
      ) : null}
    </fieldset>
  );
}
