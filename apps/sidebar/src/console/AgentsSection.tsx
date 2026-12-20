import { AgentsList, UNASSIGNED } from "@atlas/ui/console";

import { AgentLinks } from "./agent-links";
import type { ConsoleState } from "./useConsole";

/** What the Agents list draws from. */
export interface AgentsSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * Agents: every agent from Atlas with Herdr's terminals, by client, the
 * sessions with no client last. A row opens the agent, nudges it, or opens the first
 * task it names that the worklist has.
 */
export function AgentsSection({ state }: AgentsSectionProps) {
  const { agents, agent, scope } = state;
  return (
    <AgentsList
      agents={agents.shown}
      notes={agents.notes}
      systemName={state.systemName}
      scope={scope.scope}
      onScope={() => scope.setPicking(true)}
      selectedId={agent.selected}
      onSelect={(a) => agent.open(a.id)}
      showOffline={agent.showOffline}
      onShowOffline={agent.setShowOffline}
      hideIdle={agent.hideIdle}
      onHideIdle={agent.setHideIdle}
      clientOrder={[...state.config.clients.map((c) => c.key), UNASSIGNED]}
      folded={agent.folded}
      onFold={agent.setFolded}
      onMessage={(a) => agent.open(a.id)}
      onNudge={(a) => agent.messages.tell(a, { nudge: true })}
      openTask={(a) => {
        const ref = a.refs?.find((r) => AgentLinks.task(state.items, r));
        return ref ? () => state.go.openTask(ref) : null;
      }}
      pendingId={agent.messages.pending}
      now={state.now}
    />
  );
}
