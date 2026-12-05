import { useLayoutEffect, useRef } from "react";

import { ScreenFollow } from "../screen-follow";
import { SessionInput, type SessionInputProps } from "./SessionInput";

/** The terminal's screen as the console last read it. */
export interface SessionScreen {
  /** The screen's text, cleaned, or null before the first read. */
  text: string | null;
  /** live: read on time; waiting: no answer yet; unreachable: the last read failed. */
  state: "live" | "waiting" | "unreachable";
  /** Why the terminal is not reachable, in words. */
  reason?: string | null;
}

/** What an agent's session shows and does. */
export interface AgentSessionProps extends Omit<
  SessionInputProps,
  "agentName"
> {
  /** The agent's name, for the screen's and the input's names. */
  agentName: string;
  /** The terminal it runs in, such as "server/t8". */
  address: string;
  /** The screen as last read. */
  screen: SessionScreen;
  /** Whether the Session view is on screen; shown again, it scrolls to the end and follows, even after the reader scrolled up. */
  shown?: boolean;
}

const stateWords = {
  live: "Live",
  waiting: "Reading the screen…",
  unreachable: "Terminal not reachable",
} as const;

/**
 * An agent's live terminal, read through Herdr: the screen as plain text in
 * the theme's monospace face with its own line breaks, scrolled to the end.
 * New output follows while the reader is at the end, and waits once they
 * scroll up; shown again after a look at Plan, it goes back to the end.
 * Under it, one line to send the agent. The text is only ever
 * rendered as text, so nothing on a screen can run in the page.
 */
export function AgentSession({
  agentName,
  address,
  screen,
  shown = true,
  ...input
}: AgentSessionProps) {
  const box = useRef<HTMLPreElement>(null);
  const following = useRef(true);
  const wasShown = useRef(shown);
  useLayoutEffect(() => {
    // Shown again, as after a look at Plan: back to the end, and follow.
    if (shown && !wasShown.current) following.current = true;
    wasShown.current = shown;
    const el = box.current;
    if (el && shown && following.current) el.scrollTop = ScreenFollow.end(el);
  }, [screen.text, shown]);
  return (
    <section className="console-session" aria-label={`Session · ${address}`}>
      <div className="console-session-bar">
        <span className="console-label">Terminal</span>
        <span className="console-session-address">{address}</span>
        <span
          className="console-session-state"
          data-state={screen.state}
          role="status"
        >
          {stateWords[screen.state]}
        </span>
      </div>
      {screen.state === "unreachable" ? (
        <p className="console-note console-session-reason">
          {screen.reason ?? "The dashboard host did not answer."}
        </p>
      ) : null}
      <pre
        ref={box}
        className="console-session-screen"
        role="region"
        aria-label={`Terminal screen of ${agentName}`}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolled box must be reachable by keyboard to scroll it.
        tabIndex={0}
        data-empty={screen.text === null || undefined}
        onScroll={(e) => {
          if (shown) following.current = ScreenFollow.atEnd(e.currentTarget);
        }}
      >
        {screen.text ?? "No screen read yet."}
      </pre>
      <SessionInput agentName={agentName} {...input} />
    </section>
  );
}
