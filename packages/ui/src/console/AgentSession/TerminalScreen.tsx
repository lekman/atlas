// biome-ignore-all lint/a11y/useSemanticElements: baseline in architecture.json
import { useRef } from "react";

import { useEndFollow } from "../end-follow";

/** What the plain terminal screen shows. */
export interface TerminalScreenProps {
  /** The agent's name, for the screen's name. */
  agentName: string;
  /** The screen's text, cleaned, or null before the first read. */
  text: string | null;
  /** Whether the screen is on screen; shown again, it scrolls to the end and follows. */
  shown?: boolean;
}

/**
 * The terminal's screen as plain text in the theme's monospace face with
 * its own line breaks, scrolled to the end. New output follows while the
 * reader is at the end, and waits once they scroll up; shown again after
 * a look at Plan, it goes back to the end. It is the Terminal view for a
 * terminal with no Claude transcript, and behind the Screen switch for one
 * with. The text is only ever rendered as text, so nothing on a screen can
 * run in the page.
 */
export function TerminalScreen({
  agentName,
  text,
  shown = true,
}: TerminalScreenProps) {
  const box = useRef<HTMLPreElement>(null);
  const onScroll = useEndFollow(box, shown, text);
  return (
    <pre
      ref={box}
      className="console-session-screen"
      role="region"
      aria-label={`Terminal screen of ${agentName}`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolled box must be reachable by keyboard to scroll it.
      tabIndex={0}
      data-empty={text === null || undefined}
      onScroll={onScroll}
    >
      {text ?? "No screen read yet."}
    </pre>
  );
}
