import { useId, useLayoutEffect, useRef, useState } from "react";

import { Lines } from "./lines";

/** What the box under a terminal sends, and how the last send went. */
export interface SessionInputProps {
  /** The agent's name, for the box's label. */
  agentName: string;
  /**
   * Called with a message to paste into the terminal, followed by Enter. It
   * may resolve false when the message did not go, and the text then stays.
   */
  onSend(text: string): Promise<boolean> | void;
  /** A message is on its way, from this box or another: Send waits, and the text stays. */
  pending?: boolean;
  /** What happened to the last message, in words. */
  result?: { text: string; tone: "ok" | "bad" } | null;
}

/**
 * A box to write an agent's terminal a message, and Send. The box grows
 * with its text up to five lines, then scrolls. Enter sends, Shift+Enter
 * adds a line, and nothing sends while an input method is composing. The
 * message is pasted whole and Enter pressed once, so its lines arrive as
 * one. A line above the box says Sending… while a message is on its way,
 * then what happened, so a press never goes unanswered. Send waits while
 * its own message is out, so a double press sends once even when the
 * caller gives no `pending`.
 */
export function SessionInput({
  agentName,
  onSend,
  pending = false,
  result = null,
}: SessionInputProps) {
  const id = useId();
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  // The ref stops a second press before React draws the first; the state draws Send waiting.
  const inFlight = useRef(false);
  const [sending, setSending] = useState(false);
  const message = Lines.message(text);
  const waits = pending || sending;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    // Measured from one row each time, so the box shrinks again as text goes; CSS caps it at five.
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [text]);
  const send = () => {
    if (!message || pending || inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    // Clear the box once it went, unless the reader wrote something else since.
    void new Promise<boolean | void>((done) => done(onSend(message)))
      .then((went) => {
        if (went !== false)
          setText((now) => (Lines.message(now) === message ? "" : now));
      })
      .finally(() => {
        inFlight.current = false;
        setSending(false);
      });
  };
  const status = waits ? "Sending…" : (result?.text ?? "");
  return (
    <form
      className="console-session-input"
      aria-label={`Send to ${agentName}`}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <p
        className="console-beam-status console-session-status"
        data-tone={waits ? undefined : result?.tone}
        role="status"
      >
        {status}
      </p>
      <div className="console-session-line">
        <label className="console-visually-hidden" htmlFor={`${id}-box`}>
          A message for {agentName}
        </label>
        <span className="console-session-prompt" aria-hidden="true">
          &gt;
        </span>
        <textarea
          ref={box}
          id={`${id}-box`}
          rows={1}
          maxLength={4000}
          autoComplete="off"
          spellCheck={false}
          value={text}
          placeholder={`Write to ${agentName}`}
          aria-describedby={`${id}-hint`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            const press = {
              key: e.key,
              shiftKey: e.shiftKey,
              isComposing: e.nativeEvent.isComposing,
              keyCode: e.keyCode,
            };
            if (!Lines.sendsOnEnter(press)) return;
            e.preventDefault();
            send();
          }}
        />
        <button
          type="submit"
          className="console-primary"
          aria-disabled={!message || waits || undefined}
        >
          Send
        </button>
      </div>
      <p id={`${id}-hint`} className="console-note console-session-hint">
        Enter sends; Shift+Enter starts a new line. An agent that is working
        queues the message. Keys such as the arrows, Escape and Tab can't be
        sent.
      </p>
    </form>
  );
}
