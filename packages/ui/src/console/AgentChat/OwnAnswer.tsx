import { type FormEvent, useId, useState } from "react";

/** What the box for an answer in the person's own words does. */
export interface OwnAnswerProps {
  /** Called with the words, to answer the question in the terminal. */
  onAnswer(text: string): void;
  /** An answer is on its way, so Answer waits. */
  pending?: boolean;
}

/**
 * A box for an answer that is none of the choices, as the terminal's
 * "Type something." row takes one. Answer sends the words to that row;
 * it does nothing while the box is empty.
 */
export function OwnAnswer({ onAnswer, pending = false }: OwnAnswerProps) {
  const [text, setText] = useState("");
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() && !pending) onAnswer(text.trim());
  };
  return (
    <form className="console-chat-ask-own" onSubmit={submit}>
      <label htmlFor={id} className="console-chat-ask-own-label">
        Or answer in your own words
      </label>
      <span className="console-chat-ask-own-row">
        <input
          id={id}
          className="console-chat-ask-own-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <button
          type="submit"
          className="console-secondary"
          disabled={pending || !text.trim()}
        >
          Answer
        </button>
      </span>
    </form>
  );
}
