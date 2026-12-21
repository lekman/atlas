import {
  LiveHauls,
  MissionsDayStrip,
  MissionsPaneSwitch,
} from "@atlas/ui/console";

import { RadarInputs } from "./radar-inputs";

import type { ConsoleState } from "./useConsole";

/** What the day strip on Missions draws from. */
export interface MissionsDayStripSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The day under the Missions heading, narrowed to the scope: progress on
 * the brief, the stand-up and the haul, counted from the task log until
 * the wrap runs. While the stand-up is not confirmed, it offers to ask
 * Commander for today's intention. Under it, the switch between the task
 * list and the day's other panes.
 */
export function MissionsDayStripSection({
  state,
}: MissionsDayStripSectionProps) {
  const { scope, radar } = state;
  const inScope = (client: string) => !scope.scope || client === scope.scope;
  const logged = state.log.items?.filter((t) => inScope(t.customer));
  return (
    <>
      <MissionsDayStrip
        day={RadarInputs.scopeDay(radar.day, (id) =>
          inScope(radar.dayClient(id)),
        )}
        states={radar.states}
        statesAt={
          state.worklist.liveAt ? new Date(state.worklist.liveAt) : null
        }
        // A failed or late read of the log is not a day with nothing done.
        live={
          logged && !state.log.note ? LiveHauls.of(logged, state.today) : null
        }
        scoped={Boolean(scope.scope)}
        dayNote={radar.dayNote}
        intention={
          state.hosted
            ? {
                request: state.commander.latest(`intention:${state.today}`),
                now: state.now,
                onAsk: () => void state.commander.intention(state.today),
              }
            : null
        }
        // The wrap names clients by database id and the log by page key; dayClient leaves a key as it is.
        clientName={(id) => state.systemName(radar.dayClient(id))}
      />
      <MissionsPaneSwitch
        pane={state.missions.pane}
        onPane={state.missions.setPane}
        finance={Boolean(radar.finance)}
      />
    </>
  );
}
