// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { agentsBySystem, agentState, type AgentRecord } from "../agent-state";
import { ConsoleMenu } from "../ConsoleMenu";
import { isOrchestrator } from "../herdr";
import { SectionHeading } from "../SectionHeading";
import { AgentGroup } from "./AgentGroup";

/** What the agents list shows and does. */
export interface AgentsListProps {
  /** Every agent, or null before the host answered. */
  agents: readonly AgentRecord[] | null;
  /** Why the list is missing or old, one line each. */
  notes?: readonly string[];
  /** A system's name, by its key. */
  systemName(client: string): string;
  /** The system the console is narrowed to, or null for every system. */
  scope: string | null;
  /** Opens the system picker. */
  onScope?(): void;
  /** The agent open beside the list, by id. */
  selectedId: string | null;
  /** Opens an agent. */
  onSelect(agent: AgentRecord): void;
  /** Whether offline agents show too. */
  showOffline: boolean;
  /** Called with the reader's choice for showing offline agents. */
  onShowOffline(show: boolean): void;
  /** Whether idle agents are hidden. */
  hideIdle?: boolean;
  /** Called with the reader's choice for hiding idle agents. */
  onHideIdle?(hide: boolean): void;
  /** The systems in the order the page lists them. */
  clientOrder?: readonly string[];
  /** Systems whose group is folded. */
  folded?: ReadonlySet<string>;
  /** Called with the systems folded after a heading is pressed. */
  onFold?(folded: ReadonlySet<string>): void;
  /** Opens an agent to message it. */
  onMessage(agent: AgentRecord): void;
  /** Asks an agent for a status. */
  onNudge(agent: AgentRecord): void;
  /** Opens the agent's task, when one of its tasks is on the worklist. */
  openTask?(agent: AgentRecord): (() => void) | null;
  /** An action on its way to an agent: its id, so its menu waits. */
  pendingId?: string | null;
  now: Date;
}

/** A group's agents with the one that speaks for it first. */
const orchestratorFirst = (agents: readonly AgentRecord[], group: string) => [
  ...agents.filter((a) => isOrchestrator(a, group)),
  ...agents.filter((a) => !isOrchestrator(a, group)),
];

/** Why no agent shows, in words. */
const emptyWords = (inScope: number, hideIdle: boolean, idle: number) =>
  !inScope
    ? "No agents to show."
    : hideIdle && idle > 0
      ? "No agent is active."
      : "No agent is online.";

/**
 * Agents: every agent by system, busiest first, each with the machine it
 * runs on, what it is doing and its latest activity, and a menu to message
 * it, nudge it or open its task. A system's heading folds its group; with a
 * system picked there are no headings. Offline agents are hidden until the
 * filter shows them, and the filter can hide idle ones too.
 */
export function AgentsList(props: AgentsListProps) {
  const { agents, notes = [], systemName, scope, onScope } = props;
  const { showOffline, onShowOffline, hideIdle = false } = props;
  const { onHideIdle = () => undefined, clientOrder = [] } = props;
  const inScope = (agents ?? []).filter((a) => !scope || a.customer === scope);
  const offline = inScope.filter((a) => agentState(a) === "offline").length;
  const idle = inScope.filter((a) => agentState(a) === "idle").length;
  const shown = inScope.filter((a) => {
    const state = agentState(a);
    return (
      (showOffline || state !== "offline") && (!hideIdle || state !== "idle")
    );
  });
  return (
    <div className="console-agents">
      <SectionHeading
        title="Agents"
        scope={scope ? systemName(scope) : null}
        {...(onScope ? { onScope } : {})}
      >
        <ConsoleMenu
          label="Filter"
          name="the agents"
          icon="filter"
          buttonClassName="console-chip console-icon-chip"
          items={[
            {
              label: `Show offline (${offline})`,
              checked: showOffline,
              onSelect: () => onShowOffline(!showOffline),
            },
            {
              label: `Hide idle (${idle})`,
              checked: hideIdle,
              onSelect: () => onHideIdle(!hideIdle),
            },
          ]}
        />
      </SectionHeading>
      {notes.map((n) => (
        <p key={n} className="console-request" role="status">
          {n}
        </p>
      ))}
      {agents === null ? (
        <p className="console-empty">Reading the agents…</p>
      ) : shown.length === 0 ? (
        <p className="console-empty">
          {emptyWords(inScope.length, hideIdle, idle)}
        </p>
      ) : (
        agentsBySystem(shown, clientOrder).map((group) => (
          <AgentGroup
            key={group.system}
            {...props}
            system={group.system}
            agents={orchestratorFirst(group.agents, systemName(group.system))}
          />
        ))
      )}
    </div>
  );
}
