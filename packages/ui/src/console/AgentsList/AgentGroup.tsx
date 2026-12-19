import type { AgentRecord } from "../agent-state";
import { isOrchestrator } from "../herdr";
import { AgentRow } from "./AgentRow";
import type { AgentsListProps } from ".";

/** What one system's group in the agents list shows and does. */
export interface AgentGroupProps
  extends Pick<
    AgentsListProps,
    | "systemName"
    | "scope"
    | "selectedId"
    | "onSelect"
    | "folded"
    | "onFold"
    | "onMessage"
    | "onNudge"
    | "openTask"
    | "pendingId"
    | "now"
  > {
  /** The system's key. */
  system: string;
  /** Its agents, in the order they show. */
  agents: readonly AgentRecord[];
}

/**
 * One system's agents under a heading that folds the group. With a system
 * picked the console shows only that one, so the heading goes.
 */
export function AgentGroup({
  system,
  agents,
  systemName,
  scope,
  selectedId,
  onSelect,
  folded = new Set(),
  onFold = () => undefined,
  onMessage,
  onNudge,
  openTask = () => null,
  pendingId = null,
  now,
}: AgentGroupProps) {
  const name = systemName(system);
  const isFolded = !scope && folded.has(system);
  const toggle = () => {
    const next = new Set(folded);
    if (isFolded) next.delete(system);
    else next.add(system);
    onFold(next);
  };
  return (
    <section className="console-group" aria-label={name}>
      {scope ? null : (
        <h2 className="console-group-title">
          <button
            type="button"
            className="console-group-toggle"
            aria-expanded={!isFolded}
            onClick={toggle}
          >
            <span className="console-group-chevron" aria-hidden="true">
              {isFolded ? "▸" : "▾"}
            </span>
            {name}
          </button>
          <span className="console-group-count">{agents.length}</span>
        </h2>
      )}
      {isFolded ? null : (
        <ul className="console-tasks">
          {agents.map((a) => (
            <AgentRow
              key={a.id}
              agent={a}
              leads={isOrchestrator(a, name) ? name : null}
              selected={a.id === selectedId}
              busy={pendingId === a.id}
              onSelect={() => onSelect(a)}
              onMessage={() => onMessage(a)}
              onNudge={() => onNudge(a)}
              openTask={openTask(a)}
              now={now}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
