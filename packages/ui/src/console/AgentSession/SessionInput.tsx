import { useId, useState } from "react";

import { Lines } from "./lines";

/** What the line under a terminal sends, and how the last send went. */
export interface SessionInputProps {
  /** The agent's name, for the input's label. */
  agentName: string;
  /**
   * Called with one line to type into the terminal, followed by Enter. It
   * may resolve false when the line did not go, and the line then stays.
   */
  onSend(text: string): Promise<boolean> | void;
  /** A line is on its way: Send waits, and the text stays. */
  pending?: boolean;
  /** What happened to the last line, in words. */
  result?: { text: string; tone: "ok" | "bad" } | null;
}

/**
 * One line to send an agent's terminal, and Send. The line is typed in
 * and Enter pressed, once the agent's turn is over. Keys such as the
 * arrows, Escape and Tab cannot be sent; the hint under the line says so.
 */
export function SessionInput({
  agentName,
  onSend,
  pending = false,
  result = null,
}: SessionInputProps) {
  const id = useId();
  const [text, setText] = useState("");
  const line = Lines.one(text);
  return (
    <form
      className="console-session-input"
      aria-label={`Send to ${agentName}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!line || pending) return;
        // Clear the line once it went, unless the reader typed another since.
        void Promise.resolve(onSend(line)).then((went) => {
          if (went !== false)
            setText((now) => (Lines.one(now) === line ? "" : now));
        });
      }}
    >
      <div className="console-session-line">
        <label className="console-visually-hidden" htmlFor={`${id}-line`}>
          A line for {agentName}
        </label>
        <span className="console-session-prompt" aria-hidden="true">
          &gt;
        </span>
        <input
          id={`${id}-line`}
          type="text"
          maxLength={4000}
          autoComplete="off"
          spellCheck={false}
          value={text}
          placeholder={`Type a line for ${agentName}`}
          aria-describedby={`${id}-hint`}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="submit"
          className="console-primary"
          aria-disabled={!line || pending || undefined}
        >
          Send
        </button>
      </div>
      <p id={`${id}-hint`} className="console-note console-session-hint">
        Send types one line and presses Enter, once the agent's turn is over.
        Keys such as the arrows, Escape and Tab are not supported.
      </p>
      {result ? (
        <p
          className="console-beam-status"
          data-tone={result.tone}
          role="status"
        >
          {result.text}
        </p>
      ) : null}
    </form>
  );
}
