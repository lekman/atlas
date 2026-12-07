import type { DayStates, DayView } from "@atlas/starmap-ui";

import { RadarAgenda } from "../RadarAgenda";
import { type RadarMeeting, RadarProgress } from "../radar-day";
import { RadarDayProgress } from "../RadarDayProgress";
import { RadarDaysHaul } from "../RadarDaysHaul";
import { RadarStandup } from "../RadarStandup";
import { RadarTodayOrder } from "../RadarTodayOrder";

/** What the RadarDayPanel component draws from, and what it reports. */
export interface RadarDayPanelProps {
  /** Today's day report, or null when no brief has run. */
  day: DayView | null;
  /** Each task's state now, by task id. */
  states: DayStates;
  /** The time now. */
  now: Date;
  /** The week's meetings, for today's agenda. */
  meetings: readonly RadarMeeting[];
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** Called with a task's id when the reader opens it. */
  onOpenTask(taskId: string): void;
  /** Called when the reader opens the calendar. */
  onOpenCalendar(): void;
}

/**
 * Radar's Day area, the whole day on one page. Progress on the brief runs
 * across the top. Below it the order sits beside today's meetings, and the
 * stand-up beside the day's haul. Once the wrap has run, the haul moves up
 * beside the order, because in the evening it is what the reader came for.
 * On a phone the areas stack in the same order.
 */
export function RadarDayPanel({
  day,
  states,
  now,
  meetings,
  clientName,
  onOpenTask,
  onOpenCalendar,
}: RadarDayPanelProps) {
  if (!day?.brief)
    return (
      <div className="console-radar-day">
        <p className="console-empty">The morning brief has not run today.</p>
        <RadarAgenda
          meetings={meetings}
          now={now}
          clientName={clientName}
          onOpenCalendar={onOpenCalendar}
        />
      </div>
    );
  const agenda = (
    <RadarAgenda
      meetings={meetings}
      now={now}
      clientName={clientName}
      onOpenCalendar={onOpenCalendar}
    />
  );
  const haul = (
    <RadarDaysHaul wrap={day.wrap ?? null} clientName={clientName} />
  );
  const evening = Boolean(day.wrap);
  return (
    <div className="console-radar-day">
      <RadarDayProgress
        load={day.brief.load}
        progress={RadarProgress.of(day.brief, states)}
        updatedAt={now}
      />
      <div className="console-radar-columns">
        <RadarTodayOrder
          brief={day.brief}
          states={states}
          clientName={clientName}
          onOpen={onOpenTask}
        />
        {evening ? haul : agenda}
      </div>
      <div className="console-radar-columns">
        {day.standup ? <RadarStandup standup={day.standup} /> : null}
        {evening ? agenda : haul}
      </div>
    </div>
  );
}
