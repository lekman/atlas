// biome-ignore-all lint/a11y/useSemanticElements: baseline in architecture.json
/** Whether the answer can go, and the other actions on the ask. */
export interface BeamActionsProps {
  /** The answer is complete. */
  ready: boolean;
  /** An answer is on its way: Send and Dismiss wait. */
  pending: boolean;
  /** Completes the ask's task today: the operator did what it asks. */
  onDone?(): void;
  onDismiss?(): void;
  onCopy?(): void;
}

/**
 * Send, Done, Dismiss and Copy reference in one row. Send submits the
 * form; it shows as off until the answer is complete. Done, Dismiss and
 * Copy show only when given. Done is for an ask the operator has already
 * done: it completes the task today rather than answering anyone.
 */
export function BeamActions({
  ready,
  pending,
  onDone,
  onDismiss,
  onCopy,
}: BeamActionsProps) {
  return (
    <div
      className="console-detail-actions console-beam-actions"
      role="group"
      aria-label="Answer actions"
    >
      <button
        type="submit"
        className="console-primary"
        aria-disabled={!ready || pending || undefined}
      >
        Send
      </button>
      {onDone ? (
        <button
          type="button"
          className="console-secondary"
          aria-disabled={pending || undefined}
          title="I have done this: complete the task today"
          onClick={() => !pending && onDone()}
        >
          Done
        </button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          className="console-secondary"
          aria-disabled={pending || undefined}
          title="Remove the ask as redundant"
          onClick={() => !pending && onDismiss()}
        >
          Dismiss
        </button>
      ) : null}
      {onCopy ? (
        <button type="button" className="console-secondary" onClick={onCopy}>
          Copy reference
        </button>
      ) : null}
    </div>
  );
}
