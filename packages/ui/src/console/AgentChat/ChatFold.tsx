import { useId, useState } from "react";

/** What a folded line in the chat shows. */
export interface ChatFoldProps {
  /** The one line it shows folded, such as "Thinking" or "Task notification · Tests finished". */
  label: string;
  /** What opens under it; with none, the line does not open. */
  text: string;
  /** Whether it starts open, for stories. */
  startOpen?: boolean;
}

/**
 * A small line for what is in the transcript but is neither the person
 * nor the agent speaking: the agent's thinking, a slash command, a
 * background task's notification, a recap. It sits in the label colour at
 * a smaller size, so it never reads as a message, and opens to show its
 * text when there is any.
 */
export function ChatFold({ label, text, startOpen = false }: ChatFoldProps) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  if (!text.trim()) return <p className="console-chat-fold">{label}</p>;
  return (
    <div className="console-chat-fold">
      <button
        type="button"
        className="console-chat-fold-line"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        {label}
      </button>
      {open ? (
        <p className="console-chat-fold-text" id={id}>
          {text}
        </p>
      ) : null}
    </div>
  );
}
