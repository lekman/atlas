// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
import { AGENT_STATE_WORDS, type AgentRecord, agentState } from "./agent-state";
import { type HerdrAsks, herdrAsks, lastParagraph } from "./herdr-asks";
import {
  type HerdrTerminal,
  herdrReason,
  herdrStatusWord,
} from "./herdr-terminal";

/** What a finished terminal's last message asks of the reader, or null. */
export function herdrDoneAsks(terminal: HerdrTerminal): HerdrAsks | null {
  return terminal.status === "done" ? herdrAsks(terminal.lastSaid?.text) : null;
}

/**
 * Whether a terminal waits on the reader: blocked on a question or a
 * prompt, or done with a message that asks something of them.
 */
export function herdrWaits(terminal: HerdrTerminal): boolean {
  return terminal.status === "blocked" || herdrDoneAsks(terminal) !== null;
}

/** Why a terminal waits on the reader, on one line, or null when it doesn't. */
export function herdrWaitLine(terminal: HerdrTerminal): string | null {
  const asks = herdrDoneAsks(terminal);
  if (asks) return `Holding · ${asks.title}: ${asks.items.join(" · ")}`;
  if (terminal.status !== "blocked") return null;
  const blocked = terminal.blocked ?? { kind: null, message: null };
  const what = blocked.question ?? blocked.message ?? blocked.error;
  return what ? `${herdrReason(blocked)}: ${what}` : herdrReason(blocked);
}

const isLiveTerminal = (t: HerdrTerminal) => !t.state || t.state === "live";

/** The terminals still running, those waiting on the reader first, then the working. */
export function herdrLive(agent: AgentRecord): HerdrTerminal[] {
  const rank = (t: HerdrTerminal) =>
    herdrWaits(t) ? 0 : t.status === "working" ? 1 : 2;
  return (agent.herdr ?? [])
    .filter(isLiveTerminal)
    .sort((a, b) => rank(a) - rank(b) || a.address.localeCompare(b.address));
}

/**
 * The word for what an agent is doing. With a running Herdr terminal it is
 * the word for the terminal that matters most. Question: paused mid-turn
 * on a question (Permission for a permission prompt), answered in the
 * prompt. Holding (a holding pattern): the turn is done but its last
 * message hands the reader something to do, answered with a new message. Otherwise Herdr's own
 * word: Working, Done or Idle.
 */
export function agentWord(agent: AgentRecord): {
  word: string;
  tone: "moving" | "blocked" | "waiting" | "done";
} {
  const lead = herdrLive(agent)[0];
  if (lead)
    return lead.status === "blocked"
      ? {
          word: lead.blocked?.kind === "permission" ? "Permission" : "Question",
          tone: "blocked",
        }
      : herdrWaits(lead)
        ? { word: "Holding", tone: "blocked" }
        : lead.status === "working"
          ? { word: "Working", tone: "moving" }
          : lead.status === "done"
            ? { word: "Done", tone: "done" }
            : { word: herdrStatusWord(lead), tone: "waiting" };
  const state = agentState(agent);
  return {
    word: AGENT_STATE_WORDS[state],
    tone:
      state === "working"
        ? "moving"
        : state === "waiting"
          ? "blocked"
          : "waiting",
  };
}

/**
 * Atlas's note on an agent. With a running Herdr terminal, the lines that
 * only repeat Atlas's view of the session ("Session offline", "Session
 * idle") are dropped, because Herdr's status says it better. A finished
 * turn shows the last paragraph of what the agent said.
 */
export function agentNote(agent: AgentRecord): string {
  const lead = herdrLive(agent)[0];
  if (!lead) return agent.note;
  // A finished turn's own last words say more than Atlas's note.
  if (lead.status === "done" && lead.lastSaid?.text)
    return lastParagraph(lead.lastSaid.text);
  return /^session (offline|idle|busy|waiting|limited)\b/i.test(
    agent.note.trim(),
  )
    ? ""
    : agent.note;
}
