import { type DayStates, type DayView, DayWords } from "@atlas/starmap-ui";

import type { WorkItem } from "../../sidebar/worklist/model";
import { type Range, tasksIn } from "../missions";
import { RadarProgress, type TaskStanding } from "../radar-day";

/**
 * The saved filters on the Missions toolbar: today's order as the morning
 * brief set it, the asks that wait on the reader, and every open task in
 * a range.
 */
export type SavedView = "order" | "waiting" | "open";

/** The saved filters in the toolbar's order. */
export const savedViews: readonly SavedView[] = ["order", "waiting", "open"];

/** The words each saved filter is shown by. */
export const savedViewNames: Record<SavedView, string> = {
  order: "Today's order",
  waiting: "Waiting on me",
  open: "All open",
};

/** One place in today's order, as the morning brief set it. */
export interface OrderPlace {
  /** The task's id in the task database. */
  id: string;
  position: number;
  /** The brief's reason for the place. */
  why: string;
  /** Where the task stands now, in words: "Done", "Under way", "Moved to Tue". */
  standing?: string;
}

/** What a saved view picks its tasks from. */
export interface SavedViewSources {
  /** The worklist, already narrowed to the scope. */
  items: readonly WorkItem[];
  range: Range;
  today: string;
  tomorrow: string;
  /** Today's order, or null when the morning brief has not run. */
  order: readonly OrderPlace[] | null;
  /** The asks that wait on the reader and are tasks, narrowed to the scope. */
  waiting: readonly WorkItem[];
}

const DATABASE = "db:";

const STANDING_WORDS: Record<TaskStanding, string> = {
  done: "Done",
  doing: "Under way",
  moved: "Moved",
  dropped: "Dropped",
  open: "To do",
};

/** Which tasks each saved view shows, before the search and the filter. */
export class SavedViews {
  /**
   * The view's tasks. Today's order keeps the brief's order and leaves out
   * a task the worklist no longer has. Waiting on me takes the worklist's
   * own item for an ask when it has one, so the row shows its ticket and
   * state. All open is the range, as before.
   */
  static tasks(view: SavedView, sources: SavedViewSources): WorkItem[] {
    const { items, range, today, tomorrow } = sources;
    if (view === "open") return tasksIn(items, range, today, tomorrow);
    const byRef = new Map(
      items.flatMap((t) => (t.ref && !t.meeting ? [[t.ref, t] as const] : [])),
    );
    if (view === "waiting")
      return sources.waiting.map((ask) => byRef.get(ask.ref ?? "") ?? ask);
    return [...(sources.order ?? [])]
      .sort((a, b) => a.position - b.position)
      .flatMap((place) => byRef.get(DATABASE + place.id) ?? []);
  }

  /**
   * Today's order from the day report, each place with where its task
   * stands now, or null when the morning brief has not run.
   */
  static orderOf(
    brief: DayView["brief"] | null | undefined,
    states: DayStates,
  ): OrderPlace[] | null {
    if (!brief) return null;
    return brief.planned.map((task) => {
      const standing = RadarProgress.standing(task, states);
      const moved =
        standing === "moved" && task.moveTo
          ? ` to ${DayWords.day(task.moveTo)}`
          : "";
      return {
        id: task.id,
        position: task.position,
        why: task.why,
        standing: STANDING_WORDS[standing] + moved,
      };
    });
  }

  /** A task's place in today's order, or undefined. */
  static place(
    order: readonly OrderPlace[] | null,
    task: WorkItem,
  ): OrderPlace | undefined {
    if (!task.ref?.startsWith(DATABASE)) return undefined;
    const id = task.ref.slice(DATABASE.length);
    return order?.find((p) => p.id === id);
  }

  /** The line under a task of today's order: its place, how it stands and the brief's reason. */
  static note(place: OrderPlace): string {
    return [`${place.position}.`, place.standing, place.why]
      .filter(Boolean)
      .join(" · ");
  }

  /** What the view says when it holds no task at all. */
  static empty(view: SavedView, order: readonly OrderPlace[] | null): string {
    if (view === "waiting") return "Nothing waits on you.";
    if (view === "order")
      return order === null
        ? "The morning brief has not run today."
        : "Nothing is planned for today.";
    return "";
  }
}
