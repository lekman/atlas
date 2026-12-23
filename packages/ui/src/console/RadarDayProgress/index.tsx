import type { DayView } from "@atlas/starmap-ui";
import { DayWords } from "@atlas/starmap-ui";

import {
  CalendarGrid,
  type DayProgress,
  RadarProgress,
  type TaskStanding,
} from "../radar-day";

/** What the RadarDayProgress component draws from, and what it reports. */
export interface RadarDayProgressProps {
  /** The brief's load for the day. */
  load: NonNullable<DayView["brief"]>["load"];
  /** The order's counts now, from `RadarProgress.of`. */
  progress: DayProgress;
  /** When the task states were last read, shown so the reader knows the bar is live; null when no recent read. */
  updatedAt: Date | null;
  /** The brief's sentence on the day's load, shown above the bar; left out when the bar is narrowed to one client and the sentence is about them all. */
  reason?: string | null;
}

const ORDER: readonly TaskStanding[] = [
  "done",
  "doing",
  "moved",
  "dropped",
  "open",
];
const NAMES: Record<TaskStanding, string> = {
  done: "Done",
  doing: "Under way",
  moved: "Moved",
  dropped: "Dropped",
  open: "To do",
};

/**
 * The day's progress against the morning brief, in one bar: done, moved,
 * under way, moved, dropped and to do as shares of the order, with the
 * counts in words beside it. Done is mint and under way blue, the console's
 * colours for both; the rest stay grey, because they need nothing from the reader. The load verdict is
 * a judgement and takes no status hue. The bar redraws whenever a task's
 * state changes, so it follows the day without the brief running again.
 * When the states were last read shows at the top right, on the title's
 * line.
 */
export function RadarDayProgress({
  load,
  progress,
  updatedAt,
  reason = null,
}: RadarDayProgressProps) {
  const shares = RadarProgress.shares(progress);
  const time = updatedAt ? CalendarGrid.time(updatedAt) : null;
  return (
    <section
      className="console-radar-card console-radar-progress"
      aria-label="Progress on the brief"
    >
      <div className="console-radar-progress-head">
        <div className="console-radar-progress-title">
          <h2>Progress</h2>
          <span className="console-radar-live">
            {time ? `Updated ${time}` : "Task states not read lately"}
          </span>
        </div>
        <p>
          <strong>{RadarProgress.words(progress)}</strong>
          <span>
            {DayWords.verdict(load.verdict)} · {progress.ore.done} of{" "}
            {progress.ore.planned} ore · {progress.xp} XP
          </span>
        </p>
      </div>
      {reason ? <p className="console-radar-quiet">{reason}</p> : null}
      <div
        className="console-radar-bar"
        role="img"
        aria-label={`${RadarProgress.words(progress)}, of ${progress.planned} planned`}
      >
        {ORDER.map((standing) =>
          shares[standing] ? (
            <span
              key={standing}
              data-standing={standing}
              style={{ width: `${shares[standing]}%` }}
            />
          ) : null,
        )}
      </div>
      <ul className="console-radar-legend">
        {ORDER.map((standing) => (
          <li key={standing} data-standing={standing}>
            {NAMES[standing]} {progress[standing]}
          </li>
        ))}
      </ul>
    </section>
  );
}
