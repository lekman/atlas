import type { LogItem } from "../log";

/** A finished task of the log, with the pull requests the host now reads with it. */
export type LoggedTask = LogItem & { pullRequests?: string[] | null };

/** What closing a task of each business value is worth, as the morning brief counts XP. */
const VALUE_POINTS: Readonly<Record<string, number>> = {
  negative: 0,
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  veryHigh: 4,
};

/** The day's haul so far, from the task log, before the evening wrap runs. */
export interface LiveHaul {
  /** The tasks finished today, newest first as the log has them. */
  done: readonly LoggedTask[];
  /** Their business value in XP, as the brief scores it. */
  xp: number;
  /** The distinct pull requests linked to them. */
  pullRequests: number;
}

/** Counts the day's haul from the task log while the day runs. */
export class LiveHauls {
  /** Today's finished tasks, their XP and their pull requests. */
  static of(items: readonly LoggedTask[], today: string): LiveHaul {
    const done = items.filter((item) => item.doneOn === today);
    // A stored list may hold something other than a reference; only text counts.
    const pulls = new Set(
      done.flatMap((item) =>
        (item.pullRequests ?? []).filter((p) => typeof p === "string"),
      ),
    );
    return {
      done,
      xp: done.reduce(
        (sum, item) => sum + (VALUE_POINTS[item.value ?? ""] ?? 0),
        0,
      ),
      pullRequests: pulls.size,
    };
  }

  /** The haul in one line: "3 tasks closed · 7 XP · 2 pull requests linked". */
  static words({ done, xp, pullRequests }: LiveHaul): string {
    const tasks = `${done.length} ${done.length === 1 ? "task" : "tasks"} closed`;
    const pulls = `${pullRequests} pull ${pullRequests === 1 ? "request" : "requests"} linked`;
    return `${tasks} · ${xp} XP · ${pulls}`;
  }
}
