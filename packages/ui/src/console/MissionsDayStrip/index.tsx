import type { DayStates, DayView } from "@atlas/starmap-ui";

import { RadarDayProgress } from "../RadarDayProgress";
import { RadarDaysHaul } from "../RadarDaysHaul";
import { RadarStandup } from "../RadarStandup";
import { type LiveHaul, RadarProgress } from "../radar-day";
import { IntentionButton, type IntentionButtonProps } from "./IntentionButton";

/** What the strip at the top of Missions draws from. */
export interface MissionsDayStripProps {
  /** Today's day report, or null when no brief has run. */
  day: DayView | null;
  /** Each task's state now, by task id. */
  states: DayStates;
  /** When the task states were last read, or null when no read is recent. */
  statesAt: Date | null;
  /** The haul so far from the task log, until the wrap runs; null while it is read. */
  live: LiveHaul | null;
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** True when the strip is narrowed to one client, so the brief's sentence on the whole day's load is left out. */
  scoped?: boolean;
  /** What shows in place of progress before the day report has answered or when it failed, and above a kept brief when a new read failed; null when it has answered. */
  dayNote?: string | null;
  /** The request for today's intention, shown as a button while the stand-up is not confirmed; null where it cannot be sent. */
  intention?: IntentionButtonProps | null;
}

/**
 * The day at the top of Missions: progress on the morning brief with its
 * load sentence across the width, then the stand-up beside the day's
 * haul. The haul counts from the task log during the day and shows the
 * wrap once it has run. Without a brief, the progress is left out and the
 * stand-up and the haul still show; on a phone the cards stack.
 */
export function MissionsDayStrip({
  day,
  states,
  statesAt,
  live,
  clientName,
  scoped = false,
  dayNote = null,
  intention = null,
}: MissionsDayStripProps) {
  const brief = day?.brief;
  const ask =
    // Only a day that has been read says whether the stand-up is confirmed.
    intention && day && !day.standup?.confirmed ? (
      <IntentionButton {...intention} />
    ) : null;
  return (
    <div className="console-radar-day console-missions-strip">
      {brief && dayNote ? (
        <p className="console-request" role="status">
          {dayNote}
        </p>
      ) : null}
      {brief ? (
        <RadarDayProgress
          load={brief.load}
          progress={RadarProgress.of(brief, states)}
          updatedAt={statesAt}
          reason={scoped ? null : brief.load.reason}
        />
      ) : (
        <p className="console-empty">
          {dayNote ?? "The morning brief has not run today."}
        </p>
      )}
      <div className="console-radar-columns">
        {day?.standup ? (
          <div>
            <RadarStandup standup={day.standup} />
            {ask}
          </div>
        ) : (
          ask
        )}
        <RadarDaysHaul
          wrap={day?.wrap ?? null}
          clientName={clientName}
          live={live}
          states={states}
        />
      </div>
    </div>
  );
}
