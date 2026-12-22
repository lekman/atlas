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
    /** Questions the operator answered that day, counted apart from the work; left out by an older wrap. */
    answered?: number;
    moved: ReadonlyArray<DayTask & { from: string | null; to: string }>;
    held: ReadonlyArray<DayTask & { claimedBy: string }>;
    promiseKept: DayPromiseKept | null;
    tomorrow: readonly string[];
  };
}

/** A task's state in the task database now, by task id: "done", "dropped", "doing" and so on. */
export type DayStates = Readonly<Record<string, string>>;
