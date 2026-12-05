import { herdrStatusWord, type HerdrTerminal } from "../herdr";

/** What a Herdr chip shows. */
export interface HerdrChipProps {
  /** The terminal the chip names. */
  terminal: HerdrTerminal;
  /** Whether the chip names the terminal's own status too. */
  showStatus?: boolean;
}

const herdrTone = (t: HerdrTerminal) =>
  t.status === "blocked"
    ? "blocked"
    : t.status === "working"
      ? "moving"
      : "waiting";

/**
 * A Herdr terminal in one chip: the machine and the terminal's id, as
 * "Herdr server · t11". The agent's own badge carries Herdr's status, so a
 * chip repeats it only when the agent runs in more than one terminal.
 */
export function HerdrChip({ terminal, showStatus = false }: HerdrChipProps) {
  const word = herdrStatusWord(terminal);
  const machine = terminal.machine ?? terminal.address.split("/")[0];
  const id = terminal.terminal ?? terminal.address;
  return (
    <span
      className="console-badge console-herdr-chip"
      data-tone={showStatus ? herdrTone(terminal) : undefined}
      title={`Herdr terminal ${terminal.address}: ${word}`}
    >
      Herdr {machine} · {id}
      {showStatus ? ` · ${word}` : ""}
    </span>
  );
}

/** What the orchestrator badge shows. */
export interface OrchestratorBadgeProps {
  /** The group the agent speaks for, by its name. */
  group: string;
}

/**
 * Marks the agent that speaks for its group. Shown in the neutral tone,
 * since status hues are kept for status.
 */
export function OrchestratorBadge({ group }: OrchestratorBadgeProps) {
  return (
    <span
      className="console-badge console-orchestrator"
      title={`Orchestrator: speaks for ${group}`}
    >
      ◆ Orchestrator
    </span>
  );
}
