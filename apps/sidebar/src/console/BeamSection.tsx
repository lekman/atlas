import { BeamList } from "@atlas/ui/console";

import { AskDone } from "./ask-done";
import type { ConsoleState } from "./useConsole";

/** What the Beam list draws from. */
export interface BeamSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * Beam: every ask that waits on the operator, by client, with a search
 * and a switch for asks already answered. An ask that is a task has
 * Done on its row, which completes the task today.
 */
export function BeamSection({ state }: BeamSectionProps) {
  const { beam, scope, askDone } = state;
  return (
    <BeamList
      rows={beam.rows}
      notes={askDone.error ? [...beam.notes, askDone.error] : beam.notes}
      operator={beam.operator}
      systemName={state.systemName}
      clientOrder={state.config.clients.map((c) => c.key)}
      scope={scope.scope}
      onScope={() => scope.setPicking(true)}
      selectedKey={beam.selected}
      onSelect={beam.open}
      answered={beam.isAnswered}
      onDone={(item) => void askDone.done(item)}
      canDone={(item) => AskDone.task(item) !== null}
      completing={askDone.pending}
      query={beam.query}
      onQuery={beam.setQuery}
      showAnswered={beam.showAnswered}
      onShowAnswered={beam.setShowAnswered}
      now={state.now}
    />
  );
}
