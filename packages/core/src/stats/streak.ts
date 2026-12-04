import { StatCalendar } from "./calendar";

/**
 * Working days in a row with at least one task done. The run ends today,
 * or on the working day before when nothing is done yet today. Saturdays
 * and Sundays neither count nor break a run.
 */
export class Streaks {
  /** The run of working days in `days` that ends today or on the working day before. */
  static count(days: ReadonlySet<string>, today: string): number {
    let day = StatCalendar.workingDayOnOrBefore(today);
    if (day === today && !days.has(day))
      day = StatCalendar.previousWorkingDay(day);
    let run = 0;
    while (days.has(day)) {
      run += 1;
      day = StatCalendar.previousWorkingDay(day);
    }
    return run;
  }
}
