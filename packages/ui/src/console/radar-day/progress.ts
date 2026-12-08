import { type DayStates, type DayView, DayWords } from "@atlas/starmap-ui";

/** How far the day has come against the brief's order. */
export interface DayProgress {
  planned: number;
  done: number;
  /** Moved to another day, by the brief or since. */
  moved: number;
  /** Dropped or closed without being done. */
  dropped: number;
  /** Under way: doing or in review. */
  doing: number;
  /** Not started yet. */
  open: number;
  /** Effort points planned, and those of the tasks done. */
  ore: { planned: number; done: number };
  /** Value points of the tasks done. */
  xp: number;
}

/** Each task of the order with where it stands now. */
export type TaskStanding = "done" | "doing" | "moved" | "dropped" | "open";

/** States of a task that has started and is not done: at work, in review, or approved and waiting for a merge. */
const UNDER_WAY = new Set([
  "doing",
  "review",
  "approved",
  "in progress",
  "in_progress",
]);

/** The day's live progress against the morning brief. */
export class RadarProgress {
  /** Where one task of the order stands, from its live state. */
  static standing(
    task: { id: string; moveTo: string | null },
    states: DayStates,
  ): TaskStanding {
    const since = DayWords.since(task, states);
    if (since === "Done") return "done";
    if (since === "Dropped" || since === "Closed") return "dropped";
    if (task.moveTo) return "moved";
    return UNDER_WAY.has(states[task.id] ?? "") ? "doing" : "open";
  }

  /** The counts for the whole order. */
  static of(
    brief: NonNullable<DayView["brief"]>,
    states: DayStates,
  ): DayProgress {
    const out: DayProgress = {
      planned: brief.planned.length,
      done: 0,
      moved: 0,
      dropped: 0,
      doing: 0,
      open: 0,
      ore: { planned: 0, done: 0 },
      xp: 0,
    };
    for (const task of brief.planned) {
      const standing = RadarProgress.standing(task, states);
      out[standing] += 1;
      out.ore.planned += task.effortSize;
      if (standing === "done") {
        out.ore.done += task.effortSize;
        out.xp += task.value;
      }
    }
    return out;
  }

  /** The progress in words: "1 of 4 done · 1 under way · 1 moved · 1 to do". */
  static words(progress: DayProgress): string {
    const parts = [`${progress.done} of ${progress.planned} done`];
    if (progress.doing) parts.push(`${progress.doing} under way`);
    if (progress.moved) parts.push(`${progress.moved} moved`);
    if (progress.dropped) parts.push(`${progress.dropped} dropped`);
    if (progress.open) parts.push(`${progress.open} to do`);
    return parts.join(" · ");
  }

  /** Each count as a share of the order, in per cent, for the bar. */
  static shares(progress: DayProgress): Record<TaskStanding, number> {
    const whole = progress.planned || 1;
    const share = (n: number) => Math.round((n / whole) * 1000) / 10;
    return {
      done: share(progress.done),
      doing: share(progress.doing),
      moved: share(progress.moved),
      dropped: share(progress.dropped),
      open: share(progress.open),
    };
  }
}
