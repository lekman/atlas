import type { SessionRead } from ".";
import type { TerminalSource } from "../agent-view";

/** What the terminal's line in the page's header shows. */
export interface SessionStateProps {
  /** The terminal the agent runs in, such as "server/t8". */
  address: string;
  /** How the view reads now: live, waiting, or not reachable. */
  state: SessionRead["state"];
  /** What the Terminal view draws: the chat or the plain screen. */
  source?: TerminalSource;
  /** Called with true to show the plain screen, false for the chat; without it, there is no Screen switch. */
  onScreen?(on: boolean): void;
}

const waitingWords: Record<TerminalSource, string> = {
  chat: "Reading the conversation…",
  screen: "Reading the screen…",
};

/**
 * The terminal's address and how its view reads, in small text at the
 * end of the agent page's header row, so the view itself gets the height.
 * Live has a mint dot; the words change as reads come and go, so a screen
 * reader hears them as a status. Before them, a small Screen switch
 * swaps the chat for the terminal's plain screen and back; it is pressed
 * while the screen shows.
 */
export function SessionState({
  address,
  state,
  source = "screen",
  onScreen,
}: SessionStateProps) {
  return (
    <p className="console-session-head">
      {onScreen ? (
        <button
          type="button"
          className="console-session-switch"
          aria-pressed={source === "screen"}
          onClick={() => onScreen(source !== "screen")}
        >
          Screen
        </button>
      ) : null}
      <span className="console-session-address">{address}</span>
      <span className="console-session-state" data-state={state} role="status">
        {state === "live"
          ? "Live"
          : state === "waiting"
            ? waitingWords[source]
            : "Terminal not reachable"}
      </span>
    </p>
  );
}
