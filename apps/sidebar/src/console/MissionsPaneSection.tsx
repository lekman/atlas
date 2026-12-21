import {
  type MissionsPane,
  RadarAgenda,
  RadarCalendar,
  RadarFinancePanel,
  RadarMeetingDetail,
  type RadarTicket,
  RadarTicketBoard,
} from "@atlas/ui/console";

import type { ConsoleState } from "./useConsole";

/** What one of Missions' other panes draws from. */
export interface MissionsPaneSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
  /** The pane to draw: meetings, tickets or finance. */
  pane: Exclude<MissionsPane, "tasks">;
}

/** The key Commander keeps a tracker item's requests under. */
const ticketRef = (t: RadarTicket) => `${t.system}:${t.key}`;

/** Notes on what failed or is being read again, one line each. */
function Notes({ notes }: { notes: readonly (string | null)[] }) {
  return notes
    .filter((n) => n !== null)
    .map((n) => (
      <p key={n} className="console-request" role="status">
        {n}
      </p>
    ));
}

/** The meetings: today's agenda, then the calendar, then the meeting picked. */
function Meetings({ state }: { state: ConsoleState }) {
  const { radar, scope } = state;
  const meetings = radar.meetings.filter(
    (m) => !scope.scope || m.client === scope.scope,
  );
  // A meeting picked before the scope changed stays picked only while it is in scope.
  const picked = meetings.find((m) => m.id === radar.picked) ?? null;
  return (
    <>
      <Notes notes={radar.notes} />
      <RadarAgenda
        meetings={meetings}
        now={state.now}
        clientName={state.systemName}
        onOpenCalendar={() => radar.setCalendarDay(null)}
      />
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
        <RadarMeetingDetail meeting={picked} clientName={state.systemName} />
      ) : null}
    </>
  );
}

/** The trackers' tickets by where they stand; one without a task can go to Commander to plan. */
function Tickets({ state }: { state: ConsoleState }) {
  const { radar, scope, commander } = state;
  return (
    <>
      <Notes notes={radar.notes} />
      <RadarTicketBoard
        tickets={(radar.tickets ?? []).filter(
          (t) => !scope.scope || t.client === scope.scope,
        )}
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
  );
}

/** Admin's finance pack, with a note while it is read again or when a new read failed. */
function Finance({ state }: { state: ConsoleState }) {
  const { radar } = state;
  if (!radar.finance) return null;
  return (
    <>
      <Notes
        notes={[
          radar.financeRefreshing
            ? "Reading the pack again. These figures are from the last read."
            : radar.financeError
              ? `The pack could not be read again, so these figures may be old. ${radar.financeError}`
              : null,
        ]}
      />
      <RadarFinancePanel finance={radar.finance} />
    </>
  );
}

/**
 * One of the day's views that Missions shows beside its task list, as
 * Radar's areas showed them: the meetings with today's agenda above the
 * calendar, the trackers' tickets, or Admin's finance pack.
 */
export function MissionsPaneSection({ state, pane }: MissionsPaneSectionProps) {
  if (pane === "meetings") return <Meetings state={state} />;
  if (pane === "tickets") return <Tickets state={state} />;
  return <Finance state={state} />;
}
