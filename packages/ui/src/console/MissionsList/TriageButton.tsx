import type { TriageButtonState } from "./types";

/** What the Triage button does. */
export interface TriageButtonProps {
  /** Where triage stands; pending and none disable the button. */
  triage: TriageButtonState;
  /** How many open tasks have no value or effort yet. */
  ungraded: number;
  onTriage(): void;
}

const triageHint: Record<TriageButtonState, string> = {
  send: "Ask Commander to suggest a value and an effort for each ungraded task",
  pending:
    "Commander is suggesting grades; the Triage pane opens when they arrive",
  ready: "Open the Triage pane with Commander's suggestions",
  none: "Nothing to triage: every open task has a value and an effort",
};

/**
 * The Triage button in the Missions heading, with the ungraded count. It
 * spins while Commander is suggesting grades.
 */
export function TriageButton({
  triage,
  ungraded,
  onTriage,
}: TriageButtonProps) {
  const off = triage === "pending" || triage === "none";
  return (
    <button
      type="button"
      className="console-chip console-chip-strong console-triage"
      data-triage={triage}
      aria-disabled={off ? true : undefined}
      title={triageHint[triage]}
      onClick={() => (off ? undefined : onTriage())}
    >
      {triage === "pending" ? (
        <span className="console-triage-spin" aria-hidden="true" />
      ) : null}
      Triage{ungraded ? ` ${ungraded}` : ""}
      {ungraded ? (
        <span className="console-visually-hidden"> ungraded</span>
      ) : null}
      {triage === "pending" ? (
        <span className="console-visually-hidden">, waiting for Commander</span>
      ) : triage === "ready" ? (
        <span className="console-visually-hidden">, suggestions ready</span>
      ) : null}
    </button>
  );
}
