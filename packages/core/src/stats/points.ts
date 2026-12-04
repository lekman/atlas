import type { Effort } from "../model";
import type { MapStatsTally } from "./map-stats";
import {
  orePerEffort,
  xpPerValue,
  type BusinessValue,
  type FinishedTask,
} from "./types";

/** The points a finished task gives, and the tally of a set of tasks. */
export class StatPoints {
  /** Effort points: XS 1, S 2, M 3, L 5, XL 8. Unsized counts as M. */
  static ore(effort: Effort | null): number {
    return orePerEffort[effort ?? "M"];
  }

  /** Value points: low 1, medium 2, high 3, veryHigh 4. Anything else gives 0. */
  static xp(value: BusinessValue | null): number {
    return value ? xpPerValue[value] : 0;
  }

  /** How many tasks, and the sum of their value and effort points. */
  static tally(tasks: readonly FinishedTask[]): MapStatsTally {
    let xp = 0;
    let ore = 0;
    for (const task of tasks) {
      xp += StatPoints.xp(task.value);
      ore += StatPoints.ore(task.effort);
    }
    return { done: tasks.length, xp, ore };
  }
}
