/** Props of a beam's ready answers. */
export type ReadyAnswersProps = Readonly<{
  /** The answers the agent offers. */
  options: readonly string[];
  /** The words in the answer box, so the chosen answer shows pressed. */
  draft: string;
  /** Called with an answer chosen: it fills the answer box. */
  onChoose(option: string): void;
  /** Called with an answer double clicked: it is chosen and sent. */
  onSend(option: string): void;
  /** True while an answer is sending: the choices wait until it went out or failed. */
  disabled?: boolean;
}>;

/**
 * The ready answers a beam offers, as a multiple choice question does.
 * Choosing one fills the answer box and sends nothing, so a slip costs
 * nothing; a double click chooses and sends at once.
 */
export function ReadyAnswers({
  options,
  draft,
  onChoose,
  onSend,
  disabled = false,
}: ReadyAnswersProps) {
  if (!options.length) return null;
  return (
    <div
      role="group"
      aria-label="Ready answers"
      style={{ display: "flex", flexWrap: "wrap", gap: 6 }}
    >
      {options.map((option) => {
        const chosen = draft === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={chosen}
            disabled={disabled}
            onClick={() => onChoose(option)}
            onDoubleClick={() => onSend(option)}
            style={{
              minHeight: 30,
              padding: "6px 10px",
              font: "inherit",
              color: "inherit",
              textAlign: "left",
              background: chosen ? "var(--line)" : "none",
              border: `1px solid ${chosen ? "var(--text)" : "var(--line)"}`,
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
