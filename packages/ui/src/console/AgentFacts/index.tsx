import { formatAgo } from "../../sidebar/format";
import type { AgentRecord } from "../agent-state";
import { ContextWords } from "../context-words";
import {
  agentWord,
  herdrLive,
  isOrchestrator,
  type HerdrTerminal,
} from "../herdr";
import { HerdrChip } from "../HerdrChip";

/** What an agent's facts show. */
export interface AgentFactsProps {
  /** The agent open in Agents. */
  agent: AgentRecord;
  /** A system's name, by its key. */
  systemName(client: string): string;
  now: Date;
}

/** The agent's own facts, in the order the reader scans them. */
const agentFacts = (
  agent: AgentRecord,
  system: string,
  now: Date,
): Array<[string, string]> => {
  const activity = agent.session?.activity;
  const machines = [
    ...new Set(
      herdrLive(agent)
        .map((t) => t.machine)
        .filter((m) => m !== null),
    ),
  ];
  const ago = (at: string) => formatAgo(new Date(at), now);
  const context = ContextWords.of(agent.contextTokens);
  return [
    ["Status", agentWord(agent).word],
    ...(agent.session?.since
      ? [["Since", ago(agent.session.since)] as [string, string]]
      : []),
    ["System", system],
    ...(isOrchestrator(agent, system)
      ? [["Role", `Orchestrator, speaks for ${system}`] as [string, string]]
      : []),
    ["Machine", machines.length ? machines.join(", ") : agent.host],
    ...(activity?.startedAt
      ? [["Session", `started ${ago(activity.startedAt)}`] as [string, string]]
      : []),
    ...(activity?.lastCallAt
      ? [["Last call", ago(activity.lastCallAt)] as [string, string]]
      : []),
    ...(typeof activity?.toolCalls === "number"
      ? [["Tool calls", String(activity.toolCalls)] as [string, string]]
      : []),
    ...(context ? [["Context", context] as [string, string]] : []),
  ];
};

/** A terminal's place: its space, its folder and how many turns it took. */
const terminalFacts = (t: HerdrTerminal): Array<[string, string]> => [
  ...(t.where ? [["Space", t.where] as [string, string]] : []),
  ...(t.cwd ? [["Folder", t.cwd] as [string, string]] : []),
  ...(typeof t.turn === "number"
    ? [["Turns", String(t.turn)] as [string, string]]
    : []),
];

/** Terms and values as a list of facts; long values end in an ellipsis and show whole on hover. */
function Facts({ facts }: { facts: Array<[string, string]> }) {
  return (
    <dl className="console-facts console-agent-facts">
      {facts.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd className="console-clip" title={value}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * An agent's metadata, at the top of its right-hand column: its status,
 * how long it has been in it, its system and machine, its session, the
 * context it holds ("76k of 200k"), and for each Herdr terminal its chip,
 * space, folder and turns.
 */
export function AgentFacts({ agent, systemName, now }: AgentFactsProps) {
  const terminals = herdrLive(agent);
  return (
    <section className="console-agent-meta" aria-label="Facts">
      <Facts facts={agentFacts(agent, systemName(agent.customer), now)} />
      {terminals.map((t) => (
        <div key={t.address} className="console-herdr-card">
          <HerdrChip terminal={t} showStatus />
          <Facts facts={terminalFacts(t)} />
        </div>
      ))}
    </section>
  );
}
