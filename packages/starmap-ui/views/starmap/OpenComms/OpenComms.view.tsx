/** Props of the Open comms switch. */
export type OpenCommsProps = Readonly<{
  /** Open comms is on. */
  on: boolean;
  /** Called when the reader ticks or clears it. */
  onChange(on: boolean): void;
}>;

/**
 * Open comms, a checkbox in the Beams header beside the close button.
 * While it is ticked, the oldest unanswered beam opens by itself, and the
 * next opens after each answer, so the reader can work through them.
 */
export function OpenComms({ on, onChange }: OpenCommsProps) {
  return (
    <label
      title="Open the oldest beam by itself, then the next after each answer"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        marginRight: 8,
        color: on ? "var(--hud-text)" : "var(--hud-label)",
        cursor: "pointer",
      }}
    >
      <input
        type="checkbox"
        checked={on}
        onChange={(event) => onChange(event.target.checked)}
        style={{ margin: 0, accentColor: "var(--hud-text)" }}
      />
      Open comms
    </label>
  );
}
