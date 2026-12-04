/** Props of a permission prompt's answer. */
export type BeamDecisionProps = Readonly<{
  /** The prompt's choices, Approve first. */
  options: readonly string[];
  /** An answer is on its way: both buttons wait. */
  pending: boolean;
  /** Called with the choice to send. */
  onSend(choice: string): void;
}>;

const button = {
  minHeight: 32,
  padding: "6px 14px",
  font: "inherit",
  border: "1px solid var(--line)",
  borderRadius: 4,
  cursor: "pointer",
} as const;

/**
 * A permission prompt's answer: one button per choice, sent at once.
 * Approve, the first, is filled, so it reads as the answer that lets the
 * agent go on; Reject is outlined. There is no answer box, because the
 * prompt takes nothing else.
 */
export function BeamDecision({ options, pending, onSend }: BeamDecisionProps) {
  return (
    <div role="group" aria-label="Decision" style={{ display: "flex", gap: 8 }}>
      {options.map((choice, n) => (
        <button
          key={choice}
          type="button"
          disabled={pending}
          onClick={() => onSend(choice)}
          style={{
            ...button,
            background: n === 0 ? "var(--text)" : "none",
            color: n === 0 ? "var(--map-ground, #060a12)" : "var(--text)",
          }}
        >
          {choice}
        </button>
      ))}
    </div>
  );
}
