/** Whether the answer can go, and the other actions on the ask. */
export interface BeamActionsProps {
  /** The answer is complete. */
  ready: boolean;
  /** An answer is on its way: Send and Dismiss wait. */
  pending: boolean;
  onDismiss?(): void;
  onCopy?(): void;
}

/**
 * Send, Dismiss and Copy reference in one row. Send submits the form;
 * it shows as off until the answer is complete. Dismiss and Copy show only
 * when given.
 */
export function BeamActions({
  ready,
  pending,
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
