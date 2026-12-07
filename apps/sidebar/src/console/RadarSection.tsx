import {
  RadarCalendar,
  RadarDashboard,
  RadarDayPanel,
  RadarFinancePanel,
  RadarMeetingDetail,
  RadarTicketBoard,
  type RadarTicket,
} from "@atlas/ui/console";

import type { ConsoleState } from "./useConsole";

/** What Radar draws from. */
export interface RadarSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/** The key Commander keeps a tracker item's requests under. */
const ticketRef = (t: RadarTicket) => `${t.system}:${t.key}`;

/** What failed while reading Radar's sources, one line each. */
function Notes({ notes }: { notes: readonly string[] }) {
  return notes.map((n) => (
    <p key={n} className="console-request" role="status">
      {n}
    </p>
  ));
}

/**
 * Radar, the day dashboard: the day report against the worklist, the
 * calendar, the trackers' tickets as a board, and Admin's finance pack
 * when this machine has one. A ticket without a task can go to Commander
 * to plan; one with a task opens it in Missions, as does a task of the day.
 */
export function RadarSection({ state }: RadarSectionProps) {
  const { radar, scope, commander } = state;
  const inScope = (client: string) => !scope.scope || client === scope.scope;
  const meetings = radar.meetings.filter((m) => inScope(m.client));
  return (
    <RadarDashboard
      area={radar.area}
      onArea={radar.setArea}
      scope={scope.scope ? state.systemName(scope.scope) : null}
      onScope={() => scope.setPicking(true)}
      day={
        <>
          {radar.dayError ? <Notes notes={[radar.dayError]} /> : null}
          <RadarDayPanel
            day={radar.day}
            states={radar.states}
            now={state.now}
            meetings={meetings}
            clientName={(id) => state.systemName(radar.dayClient(id))}
            onOpenTask={(id) => state.go.openTask(`db:${id}`)}
            onOpenCalendar={() => radar.setArea("meetings")}
          />
        </>
      }
      meetings={
        <>
          <Notes notes={radar.notes} />
          <RadarCalendar
            meetings={meetings}
            now={state.now}
            span={radar.span}
            onSpan={radar.setSpan}
            selectedId={radar.picked?.id ?? null}
            onSelect={(m) => radar.setPicked(m.id)}
            clientName={state.systemName}
          />
          {radar.picked ? (
            <RadarMeetingDetail
              meeting={radar.picked}
              clientName={state.systemName}
            />
          ) : null}
        </>
      }
      tickets={
        <>
          <Notes notes={radar.notes} />
          <RadarTicketBoard
            tickets={(radar.tickets ?? []).filter((t) => inScope(t.client))}
            clientName={state.systemName}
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
        </>
      }
      finance={
        radar.finance ? <RadarFinancePanel finance={radar.finance} /> : null
      }
    />
  );
}
