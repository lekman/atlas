import { scopeChoices, ScopeSheet } from "@atlas/ui/console";

import type { ConsoleState } from "./useConsole";

/** What the scope sheet draws from. */
export interface ScopePanelProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The sheet that narrows the console to one system, with each system's
 * count in the range Missions shows. A pick is kept on this device and
 * closes the task open.
 */
export function ScopePanel({ state }: ScopePanelProps) {
  const { scope, missions } = state;
  return (
    <ScopeSheet
      {...scopeChoices(
        state.items,
        state.config.clients,
        missions.range,
        state.today,
        state.tomorrow,
      )}
      scope={scope.scope}
      onPick={(next) => {
        scope.pick(next);
        missions.setSelected(null);
      }}
      onCancel={() => scope.setPicking(false)}
    />
  );
}
