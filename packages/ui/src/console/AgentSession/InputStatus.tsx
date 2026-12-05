import { useEffect, useState } from "react";

import { type Turn, TurnStats } from "../turn-stats";

/** What the line under the send box shows. */
export interface InputStatusProps {
  /** A message is on its way. */
  sending: boolean;
  /** What happened to the last message, in words; it replaces the turn's figures for a while. */
  result: { text: string; tone: "ok" | "bad" } | null;
  /** The agent's latest turn, from its transcript. */
  turn?: Turn | null;
  /** Whether the agent is working now, so the turn's time keeps counting. */
  working?: boolean;
}

/** How long a result replaces the figures: a short while for Sent, longer for a refusal. */
const SHOWN = { ok: 5000, bad: 15000 } as const;

/** The time now, in milliseconds, again each second while `on`. Ticks on the page alone, with no call to the host. */
function useClock(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [on]);
  return now;
}

/**
 * The one quiet line under the send box, as Claude Code's own status
 * line: the turn's time and output tokens, "15m 11s · ↓ 266.5k tokens".
 * While the agent works, the time counts up each second; idle, it is how
 * long the last turn took. Sending… and what happened to a message take
 * the line's place for a few seconds, in a live region, so a screen
 * reader hears them; the figures sit outside it, so the ticking is never
 * read out. Tabular figures in the HUD label colour.
 */
export function InputStatus({
  sending,
  result,
  turn = null,
  working = false,
}: InputStatusProps) {
  const [shown, setShown] = useState(result);
  useEffect(() => {
    setShown(result);
    if (!result) return;
    const timer = setTimeout(() => setShown(null), SHOWN[result.tone]);
    return () => clearTimeout(timer);
  }, [result]);
  const told = sending ? "Sending…" : (shown?.text ?? "");
  const now = useClock(working && !told);
  return (
    <p className="console-session-status">
      <span
        role="status"
        className="console-session-told"
        data-tone={sending ? undefined : shown?.tone}
      >
        {told}
      </span>
      {told ? null : (
        <span className="console-session-stats">
          {TurnStats.words(turn, working, now)}
        </span>
      )}
    </p>
  );
}
