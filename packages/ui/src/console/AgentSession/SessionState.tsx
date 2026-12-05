import type { SessionScreen } from ".";

/** What the terminal's line in the page's header shows. */
export interface SessionStateProps {
  /** The terminal the agent runs in, such as "server/t8". */
  address: string;
  /** How the screen reads now: live, waiting, or not reachable. */
  state: SessionScreen["state"];
}

const stateWords = {
  live: "Live",
  waiting: "Reading the screen…",
  unreachable: "Terminal not reachable",
} as const;

/**
 * The terminal's address and how its screen reads, in small text at the
 * end of the agent page's header row, so the terminal itself gets the
 * height. Live has a mint dot; the words change as reads come and go, so
 * a screen reader hears them as a status.
 */
export function SessionState({ address, state }: SessionStateProps) {
  return (
    <p className="console-session-head">
      <span className="console-session-address">{address}</span>
      <span className="console-session-state" data-state={state} role="status">
        {stateWords[state]}
      </span>
    </p>
  );
}
