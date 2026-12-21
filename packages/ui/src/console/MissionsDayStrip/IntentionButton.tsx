import {
  type CommanderRequest,
  OPEN_STATES,
} from "../../sidebar/requests/model";

/** What the button that asks Commander for today's intention draws from. */
export interface IntentionButtonProps {
  /** The last request for today's intention, or null when none was sent. */
  request: Pick<CommanderRequest, "state" | "summary"> | null;
  /** Why the request could not be sent at all, in words, or null. */
  error: string | null;
  /** Sends the request to Commander. */
  onAsk(): void;
}

/**
 * Asks Commander to set today's intention. Commander then asks the reader
 * for the intention, the virtue and the promises, and confirms the
 * stand-up. While the request is open the button gives way to a line that
 * says so, and after a failure the reason shows above the button.
 */
export function IntentionButton({
  request,
  error,
  onAsk,
}: IntentionButtonProps) {
  if (request && OPEN_STATES.has(request.state))
    return (
      <p className="console-radar-quiet" role="status">
        Asked Commander. It will ask you for the intention, the virtue and the
        promises.
      </p>
    );
  if (request?.state === "done")
    return (
      <p className="console-radar-quiet" role="status">
        {request.summary || "Commander has today's intention."}
      </p>
    );
  const failed =
    error ??
    (request?.state === "failed"
      ? request.summary || "Commander could not be asked."
      : null);
  return (
    <div className="console-intention">
      {failed ? (
        <p className="console-request" role="alert">
          {failed}
        </p>
      ) : null}
      <button
        type="button"
        className="console-chip console-chip-strong"
        onClick={onAsk}
      >
        Set today's intention
      </button>
    </div>
  );
}
