import { BeamList } from "@atlas/ui/console";

import type { ConsoleState } from "./useConsole";

/** What the Beam list draws from. */
export interface BeamSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * Beam: every ask that waits on the operator, by client, with a search
 * and a switch for asks already answered.
 */
export function BeamSection({ state }: BeamSectionProps) {
  const { beam, scope } = state;
  return (
    <BeamList
      rows={beam.rows}
      notes={beam.notes}
      operator={beam.operator}
      systemName={state.systemName}
      clientOrder={state.config.clients.map((c) => c.key)}
      scope={scope.scope}
      onScope={() => scope.setPicking(true)}
      selectedKey={beam.selected}
      onSelect={beam.open}
      answered={beam.isAnswered}
      query={beam.query}
      onQuery={beam.setQuery}
      showAnswered={beam.showAnswered}
      onShowAnswered={beam.setShowAnswered}
      now={state.now}
    />
  );
}
