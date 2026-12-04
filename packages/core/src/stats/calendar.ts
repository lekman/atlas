const dayLength = 24 * 60 * 60 * 1000;

/**
 * Days as `YYYY-MM-DD` text: the day an instant falls on in a time zone,
 * and stepping between days. Working days are Monday to Friday, and a week
 * starts on Monday. Arithmetic runs on UTC midnights, so no time zone or
 * daylight saving change can move a day.
 */
export class StatCalendar {
  /** The day `instant` falls on in `timeZone`, such as `Europe/Stockholm`. */
  static dayIn(instant: Date, timeZone: string): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(instant);
  }

  /** The day `count` days after `day`; a negative count goes back. */
  static addDays(day: string, count: number): string {
    const time = Date.parse(`${day}T00:00:00Z`) + count * dayLength;
    return new Date(time).toISOString().slice(0, 10);
  }

  /** The day of the week, 1 for Monday to 7 for Sunday. */
  static weekday(day: string): number {
    const sunday = new Date(Date.parse(`${day}T00:00:00Z`)).getUTCDay();
    return sunday === 0 ? 7 : sunday;
  }

  /** Whether the day is Monday to Friday. */
  static isWorkingDay(day: string): boolean {
    return StatCalendar.weekday(day) <= 5;
  }

  /** The Monday of the week the day is in. */
  static weekStart(day: string): string {
    return StatCalendar.addDays(day, 1 - StatCalendar.weekday(day));
  }

  /** The last working day before `day`. */
  static previousWorkingDay(day: string): string {
    let before = StatCalendar.addDays(day, -1);
    while (!StatCalendar.isWorkingDay(before))
      before = StatCalendar.addDays(before, -1);
    return before;
  }

  /** `day` when it is a working day, otherwise the working day before it. */
  static workingDayOnOrBefore(day: string): string {
    return StatCalendar.isWorkingDay(day)
      ? day
      : StatCalendar.previousWorkingDay(day);
  }
}
