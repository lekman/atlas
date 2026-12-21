import {
  type CommanderRequest,
  OPEN_STATES,
} from "../../sidebar/requests/types";

/** How long an open request may go without a word before the button offers to ask again: 30 minutes. */
const QUIET_MS = 30 * 60000;

/** What the button that asks Commander for today's intention draws from. */
export interface IntentionButtonProps {
  /** The last request for today's intention, or null when none was sent. */
  request: Pick<CommanderRequest, "state" | "summary" | "updatedAt"> | null;
  /** The time now, which tells a request that went quiet from one being worked. */
  now: Date;
  /** Sends the request to Commander. */
  onAsk(): void;
}

/**
 * Asks Commander to set today's intention. Commander then asks the reader
 * for the intention, the virtue and the promises, and confirms the
 * stand-up. While the request is open a line says so, and the button
 * comes back only when the request has had no word for 30 minutes. Once
 * Commander has answered, only its word shows. A failed request shows its
 * reason above the button.
 */
export function IntentionButton({ request, now, onAsk }: IntentionButtonProps) {
  const open = request !== null && OPEN_STATES.has(request.state);
  const quiet =
    open && now.getTime() - Date.parse(request.updatedAt ?? "") > QUIET_MS;
  const line = open
    ? "Asked Commander. It will ask you for the intention, the virtue and the promises."
    : request && request.state !== "failed"
      ? request.summary || "Commander has today's intention."
      : null;
  const failed =
    request?.state === "failed"
      ? request.summary || "Commander could not be asked."
      : null;
  return (
    <div className="console-intention">
      {line ? (
        <p className="console-radar-quiet" role="status">
          {line}
        </p>
      ) : null}
      {failed ? (
        <p className="console-request" role="alert">
          {failed}
        </p>
      ) : null}
      {!request || failed || quiet ? (
        <button
          type="button"
          className="console-chip console-chip-strong"
          onClick={onAsk}
        >
          {quiet ? "Ask again" : "Set today's intention"}
        </button>
      ) : null}
    </div>
  );
}
