import { beamKey, MapView } from "@atlas/ui/console";
import { askReference } from "@atlas/ui/sidebar";

import { copyText } from "../useTaskActions";
import { BeamSignals } from "./beam-signals";
import type { ConsoleState } from "./useConsole";

/** What the Map draws from. */
export interface MapSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The Map: Atlas's own dataset, drawn wide. Narrowing here lasts the page;
 * an agent or a task on the map opens in its own section. Its Beams panel
 * shows the asks Beam shows that are not answered yet, without the Atlas
 * questions whose session has ended, and answers them through Beam's own
 * calls, a terminal's question or permission prompt with the same
 * answer form as Beam.
 */
export function MapSection({ state }: MapSectionProps) {
  const { map, scope, beam } = state;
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
      beams={{
        rows: BeamSignals.open(
          beam.rows?.filter((r) => !beam.isAnswered(r.item)) ?? null,
          state.agents.all,
        ),
        complete: beam.complete,
        operator: beam.operator,
        systemName: state.systemName,
        pending: beam.answering.pending,
        failed: beam.answering.failed,
        answer: beam.answering.answer,
        copy: (item) => copyText(askReference(item, beam.operator)),
        now: state.now,
      }}
      formOf={(item) =>
        beam.rows?.find((r) => beamKey(r.item) === beamKey(item))?.form ?? null
      }
      events={map.events}
      stats={map.stats}
      day={map.day}
    />
  );
}
