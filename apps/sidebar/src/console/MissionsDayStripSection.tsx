import { MissionsDayStrip, MissionsPaneSwitch } from "@atlas/ui/console";

import { RadarInputs } from "./radar-inputs";

import type { ConsoleState } from "./useConsole";

/** What the day strip on Missions draws from. */
export interface MissionsDayStripSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
  /** The pane shown, after a pane that is gone falls back to the tasks. */
  pane: ConsoleState["missions"]["pane"];
}

/**
 * The top of Missions under its heading: the switch between the task list
 * and the day's other panes, then, on the task list only, the day narrowed
 * to the scope: progress on the brief, counting work and not questions,
 * and the stand-up. While the stand-up is not confirmed, it offers to ask
 * Commander for today's intention.
 */
export function MissionsDayStripSection({
  state,
  pane,
}: MissionsDayStripSectionProps) {
  const { scope, radar } = state;
  const inScope = (client: string) => !scope.scope || client === scope.scope;
  return (
    <>
      <MissionsPaneSwitch
        pane={pane}
        onPane={state.missions.setPane}
        finance={Boolean(radar.finance)}
      />
      {pane !== "tasks" ? null : (
        <MissionsDayStrip
          day={RadarInputs.scopeDay(
            radar.day,
            (id) => inScope(radar.dayClient(id)),
            RadarInputs.questions(state.worklist.doc),
          )}
          states={radar.states}
          statesAt={
            state.worklist.liveAt ? new Date(state.worklist.liveAt) : null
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
        />
      )}
    </>
  );
}
