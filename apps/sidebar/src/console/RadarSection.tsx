import { RadarList, type RadarTicket } from "@atlas/ui/console";
import { agendaDays } from "@atlas/ui/sidebar";

import type { ConsoleState } from "./useConsole";

/** What Radar draws from. */
export interface RadarSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/** The key Commander keeps a tracker item's requests under. */
const ticketRef = (t: RadarTicket) => `${t.system}:${t.key}`;

/**
 * Radar: the week's meetings and the trackers' tickets. A ticket without a
 * task can go to Commander to plan; one with a task opens it in Missions.
 */
export function RadarSection({ state }: RadarSectionProps) {
  const { radar, scope, commander } = state;
  return (
    <RadarList
      view={radar.view}
      onViewChange={radar.setView}
      tickets={radar.tickets}
      days={radar.events ? agendaDays(radar.events, state.now) : null}
      notes={radar.notes}
      clientOrder={state.config.clients.map((c) => c.key)}
      systemName={state.systemName}
      scope={scope.scope}
      onScope={() => scope.setPicking(true)}
      showTracked={radar.showTracked}
      onShowTracked={radar.setShowTracked}
      planning={(t) =>
        commander.open(ticketRef(t)) ? "Commander is planning this" : null
      }
      onPlan={(t) =>
        void commander.planTracker({
          system: t.system,
          key: t.key,
          title: t.title,
          customer: t.client,
          url: t.url,
          status: t.status,
          priority: t.priority,
        })
      }
      onOpenTask={(t) => state.go.openTicketTask(t.task)}
    />
  );
}
