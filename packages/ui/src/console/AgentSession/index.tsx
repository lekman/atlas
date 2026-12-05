import { useEffect, useLayoutEffect, useRef } from "react";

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
  /** Whether the Terminal view is on screen; shown again, it scrolls to the end and follows, even after the reader scrolled up. */
  shown?: boolean;
}

/**
 * An agent's live terminal, read through Herdr: the screen as plain text in
 * the theme's monospace face with its own line breaks, scrolled to the end.
 * New output follows while the reader is at the end, and waits once they
 * scroll up; shown again after a look at Plan, it goes back to the end.
 * Under it, the box to write the agent. Its address and state show in
 * the page's header row (`SessionState`), so the screen gets the height.
 * The text is only ever rendered as text, so nothing on a screen can run
 * in the page.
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
  // Where this component last scrolled the screen to, so its own scroll event is not read as the reader's.
  const ownTop = useRef<number | null>(null);
  const toEnd = (el: HTMLPreElement) => {
    el.scrollTop = ScreenFollow.end(el);
    ownTop.current = el.scrollTop;
  };
  const wasShown = useRef(shown);
  useLayoutEffect(() => {
    // Shown again, as after a look at Plan: back to the end, and follow.
    if (shown && !wasShown.current) following.current = true;
    wasShown.current = shown;
    const el = box.current;
    if (el && shown && following.current) toEnd(el);
  }, [screen.text, shown]);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // The screen shrinks as the box under it grows: a screen that follows keeps its end in view.
    const observer = new ResizeObserver(() => {
      if (following.current && el.clientHeight > 0) toEnd(el);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="console-session" aria-label={`Terminal · ${address}`}>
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
          const el = e.currentTarget;
          // Its own scroll can arrive after the box grew, when it no longer looks like the end.
          if (!shown || el.scrollTop === ownTop.current) return;
          ownTop.current = null;
          following.current = ScreenFollow.atEnd(el);
        }}
      >
        {screen.text ?? "No screen read yet."}
      </pre>
      <SessionInput agentName={agentName} {...input} />
    </section>
  );
}
