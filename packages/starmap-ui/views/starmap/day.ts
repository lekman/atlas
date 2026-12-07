/** A task the day report names, with its value points (XP) and effort points (ore). */
export interface DayTask {
  id: string;
  title: string;
  clientId: string;
  value: number;
  effortSize: number;
}

/** Whether yesterday's or today's promise was kept, and what shows it. */
export interface DayPromiseKept {
  answer: "Yes" | "No" | "Partial" | "Unclear" | "No promise";
  evidence: string;
}

/**
 * One day of Commander's day report, without money. It mirrors
 * `CommanderDay` from `@atlas/core`, which the server sends with the map;
 * the view keeps its own copy so it builds without the server.
 */
export interface DayView {
  date: string;
  brief?: {
    load: {
      verdict: "overloaded" | "full" | "room" | "unknown";
      /** Effort points planned. */
      planned: number;
      /** Effort points a usual day closes; null when unknown. */
      capacity: number | null;
      reason: string;
    };
    planned: ReadonlyArray<
      DayTask & { position: number; moveTo: string | null; why: string }
    >;
  };
  standup?: {
    yesterdaysGood: string;
    intention: string;
    virtue: "wisdom" | "justice" | "courage" | "temperance";
    promiseKept: DayPromiseKept;
    impediment: string;
    coordination: string;
    promises: ReadonlyArray<{ text: string; taskId?: string }>;
    confirmed: boolean;
  };
  wrap?: {
    done: readonly DayTask[];
    moved: ReadonlyArray<DayTask & { from: string | null; to: string }>;
    held: ReadonlyArray<DayTask & { claimedBy: string }>;
    promiseKept: DayPromiseKept | null;
    tomorrow: readonly string[];
  };
}

/** A task's state in the task database now, by task id: "done", "dropped", "doing" and so on. */
export type DayStates = Readonly<Record<string, string>>;

const verdicts = {
  overloaded: "Overloaded",
  full: "Full",
  room: "Room to spare",
  unknown: "Load unknown",
} as const;

/** Words for the day report's cards. */
export class DayWords {
  /** The load's verdict in plain words. */
  static verdict(verdict: keyof typeof verdicts): string {
    return verdicts[verdict];
  }

  /** The planned effort against a usual day, as "15 of 14 ore" or "15 ore". */
  static load(planned: number, capacity: number | null): string {
    const round = (n: number) => Math.round(n * 10) / 10;
    return capacity === null
      ? `${round(planned)} ore`
      : `${round(planned)} of ${round(capacity)} ore`;
  }

  /**
   * What happened to a task of the order since the brief, from its live
   * state: "Done" or "Dropped", or null while it is still open. A task the
   * brief moved says which day.
   */
  static since(
    task: { id: string; moveTo: string | null },
    states: DayStates,
  ): string | null {
    const state = states[task.id];
    if (state === "done" || state === "merged") return "Done";
    if (state === "dropped") return "Dropped";
    if (state === "closed") return "Closed";
    return task.moveTo ? `Moves to ${DayWords.day(task.moveTo)}` : null;
  }

  /**
   * Each task's state now, from the map's open items. A task of the order
   * that is no longer among them was closed since the brief: "closed".
   */
  static states(
    items: ReadonlyArray<{ id: string; state: string }>,
    ids: readonly string[],
  ): DayStates {
    const open = new Map(items.map((item) => [item.id, item.state]));
    return Object.fromEntries(ids.map((id) => [id, open.get(id) ?? "closed"]));
  }

  /** A day as "Tue 20 Oct". */
  static day(date: string): string {
    return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  }

  /** The XP and ore of a set of tasks, added up. */
  static sum(tasks: readonly DayTask[]): { xp: number; ore: number } {
    return tasks.reduce(
      (total, t) => ({ xp: total.xp + t.value, ore: total.ore + t.effortSize }),
      { xp: 0, ore: 0 },
    );
  }

  /** The tasks done, as "1 task done" or "3 tasks done". */
  static doneCount(count: number): string {
    return `${count} ${count === 1 ? "task" : "tasks"} done`;
  }

  /** The promise's answer as a sentence start: "Kept", "Not kept" and so on. */
  static kept(answer: DayPromiseKept["answer"]): string {
    return {
      Yes: "Kept",
      No: "Not kept",
      Partial: "Partly kept",
      Unclear: "Unclear",
      "No promise": "No promise",
    }[answer];
  }

  /** The virtue with a capital letter. */
  static virtue(virtue: string): string {
    return virtue.charAt(0).toUpperCase() + virtue.slice(1);
  }
}
