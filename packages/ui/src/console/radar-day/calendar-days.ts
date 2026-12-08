import type { CalendarSpan } from "./types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const LONG_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Midnight of a day, a number of days on. The date is worked out first and
 * the day is built from it, so no hour of the source carries over: where a
 * clock change skips 23:30 or 00:00, the result still falls on the right
 * day, at its first hour.
 */
const midnight = (d: Date, plus = 0) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus);

/** The calendar's days: which it shows, how it moves between them, and their names. */
export class CalendarDays {
  /** Whether two times fall on the same local day. */
  static sameDay(a: Date, b: Date): boolean {
    return a.toDateString() === b.toDateString();
  }

  /** The days shown: the one day, or Monday to Sunday of its week. */
  static of(day: Date, span: CalendarSpan): Date[] {
    if (span === "day") return [midnight(day)];
    const monday = midnight(day, -((day.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => midnight(monday, i));
  }

  /** The day a step back (-1) or on (1) shows: a day, or a week. */
  static step(day: Date, span: CalendarSpan, by: -1 | 1): Date {
    return midnight(day, by * (span === "week" ? 7 : 1));
  }

  /** The week a day falls in, Monday to the next Monday, to read its meetings in one bounded read. */
  static week(day: Date): { from: Date; to: Date } {
    const monday = midnight(day, -((day.getDay() + 6) % 7));
    return { from: monday, to: midnight(monday, 7) };
  }

  /** A day as the grid heads it, "Thu 12 Mar", built by hand so every system's locale data says the same. */
  static name(d: Date): string {
    return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  }

  /** A day in full, "Thursday 12 March", built by hand like `name`. */
  static longName(d: Date): string {
    return `${LONG_WEEKDAYS[d.getDay()]} ${d.getDate()} ${LONG_MONTHS[d.getMonth()]}`;
  }

  /** A time in 24-hour form: "09:30". */
  static time(d: Date): string {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}
