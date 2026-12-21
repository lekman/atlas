import { isWaiting, type WorkItem } from "../../sidebar/worklist/model";
import { type DayScope, dayScope, type Range } from "../missions";
import type { SavedView } from "./saved-views";
import type { MissionsFilter } from "./types";

/** Which of a range's tasks the Missions list shows, and how it names them. */
export class MissionsListRules {
  /** A task's key for selection and React: its ref, else its title. */
  static taskKey(task: WorkItem): string {
    return task.ref ?? task.title;
  }

  /** Whether a task matches the search words: every word in its title, ticket or system. */
  static matchesQuery(
    task: WorkItem,
    query: string,
    systemName: string,
  ): boolean {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const text = `${task.title} ${task.key ?? ""} ${systemName}`.toLowerCase();
    return words.every((word) => text.includes(word));
  }

  /** How many of the tasks are done, and how many open ones wait on a merge or a release. */
  static counts(tasks: readonly WorkItem[]): { done: number; waiting: number } {
    return {
      done: tasks.filter((t) => t.done).length,
      waiting: tasks.filter((t) => !t.done && isWaiting(t)).length,
    };
  }

  /**
   * The tasks the filter and the search let through. Done tasks show only
   * with `filter.done`, and open tasks waiting on a merge or a release only
   * with `filter.waiting`. Today's order passes the filter as all on,
   * because a task done since the brief is the day's progress and keeps
   * its place.
   */
  static visible(
    tasks: readonly WorkItem[],
    filter: MissionsFilter,
    query: string,
    systemName: (system: string) => string,
  ): WorkItem[] {
    return tasks.filter(
      (t) =>
        (filter.done || !t.done) &&
        (filter.waiting || t.done || !isWaiting(t)) &&
        MissionsListRules.matchesQuery(t, query, systemName(t.customer)),
    );
  }

  /**
   * The day's scope under the switches: today's for today's order, the
   * range's for all open, and none for the asks, which span every day.
   */
  static dayScope(
    saved: SavedView,
    items: readonly WorkItem[],
    range: Range,
    today: string,
    tomorrow: string,
  ): { scope: DayScope; title: string } | null {
    if (saved === "waiting") return null;
    const shown = saved === "order" ? "today" : range;
    return {
      scope: dayScope(items, shown, today, tomorrow),
      title: MissionsListRules.scopeTitle(shown),
    };
  }

  /** The title of the day scope panel for a range. */
  static scopeTitle(range: Range): string {
    if (range === "today") return "Today's scope";
    if (range === "tomorrow") return "Tomorrow's scope";
    return "Backlog";
  }

  /** The folded systems after the reader folds or opens one system's group. */
  static toggleFold(
    folded: ReadonlySet<string>,
    system: string,
  ): ReadonlySet<string> {
    const next = new Set(folded);
    if (next.has(system)) next.delete(system);
    else next.add(system);
    return next;
  }
}

/** A task's key for selection and React: its ref, else its title. */
export const taskKey = MissionsListRules.taskKey;

/** Whether a task matches the search words: every word in its title, ticket or system. */
export const matchesQuery = MissionsListRules.matchesQuery;
