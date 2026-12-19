// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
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
  /** The ids of the tasks that are asks waiting on the reader; each open one gets Done. */
  asks?: ReadonlySet<string>;
  /** Called with an ask's task id when the reader marks it done. */
  onDone?(taskId: string): void;
  /** The id of the task being marked done now, or null. */
  completing?: string | null;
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
 * A task that is an ask waiting on the reader also has Done while it is
 * open, so an ask the reader already did is completed today rather than
 * moved to another day.
 */
export function RadarTodayOrder({
  brief,
  states,
  clientName,
  onOpen,
  asks,
  onDone,
  completing = null,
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
                <span className="console-radar-actions">
                  {onDone &&
                  asks?.has(task.id) &&
                  standing !== "done" &&
                  standing !== "dropped" ? (
                    <button
                      type="button"
                      className="console-chip"
                      aria-disabled={completing !== null || undefined}
                      aria-label={`Done: ${task.title}`}
                      title="I have done this: complete the task today"
                      onClick={() => completing === null && onDone(task.id)}
                    >
                      Done
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="console-chip"
                    onClick={() => onOpen(task.id)}
                    aria-label={`Open ${task.title}`}
                  >
                    Open
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
