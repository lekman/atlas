// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { DayStates, DayView } from "@atlas/starmap-ui";

import { RadarAgenda } from "../RadarAgenda";
import { RadarDayProgress } from "../RadarDayProgress";
import { RadarDaysHaul } from "../RadarDaysHaul";
import { RadarStandup } from "../RadarStandup";
import { RadarTodayOrder } from "../RadarTodayOrder";
import { type RadarAsk, RadarWaiting } from "../RadarWaiting";
import { type RadarMeeting, RadarProgress } from "../radar-day";

/** What the RadarDayPanel component draws from, and what it reports. */
export interface RadarDayPanelProps {
  /** Today's day report, or null when no brief has run. */
  day: DayView | null;
  /** Each task's state now, by task id. */
  states: DayStates;
  /** The time now. */
  now: Date;
  /** When the task states were last read, or null when no read is recent. */
  statesAt: Date | null;
  /** The week's meetings, for today's agenda. */
  meetings: readonly RadarMeeting[];
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** Called with a task's id when the reader opens it. */
  onOpenTask(taskId: string): void;
  /** The ids of the tasks that are asks waiting on the reader; each open one gets Done. */
  asks?: ReadonlySet<string>;
  /** Every ask that waits on the reader and is a task; those not in the order list on their own. */
  waiting?: readonly RadarAsk[];
  /** A waiting ask's client name, by its page key; the day's own clientName takes database ids. */
  askClientName?(client: string): string;
  /** Called with an ask's task id when the reader marks it done. */
  onDoneTask?(taskId: string): void;
  /** The id of the task being marked done now, or null. */
  completing?: string | null;
  /** Called when the reader opens the calendar. */
  onOpenCalendar(): void;
}

/**
 * Radar's Day area, the whole day on one page. Progress on the brief runs
 * across the top. Asks that wait on the reader and are not in the order,
 * such as those raised after the brief, follow with Done on each. Below
 * them the order sits beside today's meetings, and the
 * stand-up beside the day's haul. Once the wrap has run, the haul moves up
 * beside the order, because in the evening it is what the reader came for.
 * On a phone the areas stack in the same order. Without a brief, a line
 * says so in place of the progress and the order, and the stand-up and
 * the haul still show.
 */
export function RadarDayPanel({
  day,
  states,
  now,
  statesAt,
  meetings,
  clientName,
  onOpenTask,
  onOpenCalendar,
  asks,
  waiting = [],
  askClientName,
  onDoneTask,
  completing = null,
}: RadarDayPanelProps) {
  const agenda = (
    <RadarAgenda
      meetings={meetings}
      now={now}
      clientName={clientName}
      onOpenCalendar={onOpenCalendar}
    />
  );
  const haul = (
    <RadarDaysHaul wrap={day?.wrap ?? null} clientName={clientName} />
  );
  const evening = Boolean(day?.wrap);
  const brief = day?.brief;
  const planned = new Set(brief?.planned.map((t) => t.id));
  const outside = waiting.filter((a) => !planned.has(a.id));
  return (
    <div className="console-radar-day">
      {brief ? (
        <RadarDayProgress
          load={brief.load}
          progress={RadarProgress.of(brief, states)}
          updatedAt={statesAt}
        />
      ) : null}
      {onDoneTask ? (
        <RadarWaiting
          asks={outside}
          clientName={askClientName ?? clientName}
          now={now}
          onDone={onDoneTask}
          onOpen={onOpenTask}
          completing={completing}
        />
      ) : null}
      <div className="console-radar-columns">
        {brief ? (
          <RadarTodayOrder
            brief={brief}
            states={states}
            clientName={clientName}
            onOpen={onOpenTask}
            {...(asks ? { asks } : {})}
            {...(onDoneTask ? { onDone: onDoneTask } : {})}
            completing={completing}
          />
        ) : (
          <p className="console-empty">The morning brief has not run today.</p>
        )}
        {evening ? haul : agenda}
      </div>
      <div className="console-radar-columns">
        {day?.standup ? <RadarStandup standup={day.standup} /> : null}
        {evening ? agenda : haul}
      </div>
    </div>
  );
}
