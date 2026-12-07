import type { DayStates, DayView } from "@atlas/starmap-ui";
import { DayWords } from "@atlas/starmap-ui";

import { RadarProgress } from "../radar-day";

/** What the RadarTodayOrder component draws from, and what it reports. */
export interface RadarTodayOrderProps {
  /** The brief's order for the day. */
  brief: NonNullable<DayView["brief"]>;
  /** Each task's state now, by task id. */
  states: DayStates;
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** Called with a task's id when the reader opens it. */
  onOpen(taskId: string): void;
}

const WORDS = {
  done: "Done",
  doing: "Under way",
  moved: "Moved",
  dropped: "Dropped",
  open: "To do",
} as const;

/**
 * Today's order, as the morning brief set it, with each task's standing
 * now. The order never changes during the day; the standing does, so a
 * task done since the brief is struck through at once. The brief's reason
 * for each place shows under it, and Open takes the reader to the task.
 */
export function RadarTodayOrder({
  brief,
  states,
  clientName,
  onOpen,
}: RadarTodayOrderProps) {
  return (
    <section className="console-radar-card" aria-labelledby="radar-today">
      <h2 id="radar-today">Today</h2>
      <p className="console-radar-quiet">{brief.load.reason}</p>
      {brief.planned.length === 0 ? (
        <p className="console-radar-quiet">Nothing is planned for today.</p>
      ) : (
        <ol className="console-radar-order">
          {brief.planned.map((task) => {
            const standing = RadarProgress.standing(task, states);
            const moved =
              standing === "moved" && task.moveTo
                ? ` to ${DayWords.day(task.moveTo)}`
                : "";
            return (
              <li key={task.id} data-standing={standing}>
                <span className="console-radar-position">{task.position}</span>
                <span className="console-radar-task">
                  <span className="console-radar-title">{task.title}</span>
                  <span className="console-radar-quiet">
                    {clientName(task.clientId)} · {task.value} XP ·{" "}
                    {task.effortSize} ore · {task.why}
                  </span>
                </span>
                <span
                  className="console-badge"
                  data-tone={
                    standing === "done"
                      ? "done"
                      : standing === "doing"
                        ? "moving"
                        : undefined
                  }
                >
                  {WORDS[standing]}
                  {moved}
                </span>
                <button
                  type="button"
                  className="console-chip"
                  onClick={() => onOpen(task.id)}
                  aria-label={`Open ${task.title}`}
                >
                  Open
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
