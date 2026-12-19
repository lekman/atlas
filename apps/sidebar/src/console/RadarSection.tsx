// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import {
  RadarCalendar,
  RadarDashboard,
  RadarDayPanel,
  RadarFinancePanel,
  RadarMeetingDetail,
  RadarTicketBoard,
  type RadarTicket,
} from "@atlas/ui/console";

import { AskDone } from "./ask-done";
import { RadarInputs } from "./radar-inputs";
import type { ConsoleState } from "./useConsole";

/** What Radar draws from. */
export interface RadarSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/** The key Commander keeps a tracker item's requests under. */
const ticketRef = (t: RadarTicket) => `${t.system}:${t.key}`;

/** What failed while reading Radar's sources or marking an ask done, one line each. */
function Notes({ notes }: { notes: readonly (string | null)[] }) {
  return notes
    .filter((n) => n !== null)
    .map((n) => (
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
 * A task of the day that is an ask waiting on the operator has Done, which
 * completes it today, as Done on the ask in Beam does.
 */
export function RadarSection({ state }: RadarSectionProps) {
  const { radar, scope, commander, beam, askDone } = state;
  const inScope = (client: string) => !scope.scope || client === scope.scope;
  const meetings = radar.meetings.filter((m) => inScope(m.client));
  // A meeting picked before the scope changed stays picked only while it is in scope.
  const picked = meetings.find((m) => m.id === radar.picked) ?? null;
  const day = RadarInputs.scopeDay(radar.day, (id) =>
    inScope(radar.dayClient(id)),
  );
  const statesAt = state.worklist.liveAt
    ? new Date(state.worklist.liveAt)
    : null;
  return (
    <RadarDashboard
      area={radar.area}
      onArea={radar.setArea}
      scope={scope.scope ? state.systemName(scope.scope) : null}
      onScope={() => scope.setPicking(true)}
      day={
        <>
          <Notes notes={[radar.dayError, askDone.error]} />
          <RadarDayPanel
            day={day}
            states={radar.states}
            now={state.now}
            statesAt={statesAt}
            meetings={meetings}
            clientName={(id) => state.systemName(radar.dayClient(id))}
            onOpenTask={(id) => state.go.openTask(`db:${id}`)}
            onOpenCalendar={() => radar.setArea("meetings")}
            {...AskDone.radar(beam.rows, askDone, inScope, state.systemName)}
          />
        </>
      }
      meetings={
        <>
          <Notes notes={radar.notes} />
          <RadarCalendar
            meetings={meetings}
            now={state.now}
            day={radar.calendarDay}
            onDay={radar.setCalendarDay}
            span={radar.span}
            onSpan={radar.setSpan}
            selectedId={picked?.id ?? null}
            onSelect={(m) => radar.setPicked(m.id)}
            clientName={state.systemName}
          />
          {picked ? (
            <RadarMeetingDetail
              meeting={picked}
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
        radar.finance ? (
          <>
            {radar.financeRefreshing ? (
              <Notes
                notes={[
                  "Reading the pack again. These figures are from the last read.",
                ]}
              />
            ) : radar.financeError ? (
              <Notes
                notes={[
                  `The pack could not be read again, so these figures may be old. ${radar.financeError}`,
                ]}
              />
            ) : null}
            <RadarFinancePanel finance={radar.finance} />
          </>
        ) : null
      }
    />
  );
}
