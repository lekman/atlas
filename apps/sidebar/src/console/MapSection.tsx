import { MapView } from "@atlas/ui/console";

import type { ConsoleState } from "./useConsole";

/** What the Map draws from. */
export interface MapSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The Map: Atlas's own dataset, drawn wide. Narrowing here lasts the page;
 * an agent or a task on the map opens in its own section. Agents' questions
 * are answered in Agents, so the Map has no panel for them.
 */
export function MapSection({ state }: MapSectionProps) {
  const { map, scope } = state;
  return (
    <MapView
      dataset={map.dataset}
      note={map.note}
      systemOf={map.systemOf}
      scope={scope.scope}
      systemName={state.systemName}
      onScope={scope.setScope}
      onOpenAgent={state.go.openAgentFromMap}
      onOpenTask={state.go.openTask}
      events={map.events}
      stats={map.stats}
    />
  );
}
