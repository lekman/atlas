import type { DayView } from "@atlas/starmap-ui";

import type { WorkItem } from "../../sidebar/worklist/model";
import { type Range, tasksIn } from "../missions";

const DATABASE = "db:";

/** The tasks Missions lists for a range, with Today in the order the morning brief computed. */
export class TodayOrder {
  /**
   * The range's tasks. Today puts the brief's tasks first, in the brief's
   * order, and the rest after them as the range has them. Tomorrow and
   * the backlog keep the range's order, as does Today when no brief ran.
   */
  static tasks(
    items: readonly WorkItem[],
    range: Range,
    today: string,
    tomorrow: string,
    brief: DayView["brief"] | null | undefined,
  ): WorkItem[] {
    const tasks = tasksIn(items, range, today, tomorrow);
    if (range !== "today" || !brief) return tasks;
    const place = new Map(
      brief.planned.map((t) => [DATABASE + t.id, t.position] as const),
    );
    const at = (task: WorkItem) =>
      place.get(task.ref ?? "") ?? Number.POSITIVE_INFINITY;
    return tasks
      .map((task, index) => ({ task, index }))
      .sort((a, b) => at(a.task) - at(b.task) || a.index - b.index)
      .map(({ task }) => task);
  }
}
