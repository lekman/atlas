const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const MONTHS = [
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

/** Dates as YYYY-MM-DD text, with Python's `date` checks. */
export class CalendarDate {
  /** The English month names, January first. */
  static readonly months: readonly string[] = MONTHS;

  /** The date, or null when `datetime.date(year, month, day)` would raise. */
  static of(year: number, month: number, day: number): string | null {
    if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1)
      return null;
    if (day > CalendarDate.daysIn(year, month)) return null;
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  /** Python 3.9's `date.fromisoformat(text).isoformat()`: exactly YYYY-MM-DD in ASCII digits, a real date; else null. */
  static fromIso(text: unknown): string | null {
    if (typeof text !== "string" || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(text))
      return null;
    const [year, month, day] = text.split("-").map(Number) as [
      number,
      number,
      number,
    ];
    return CalendarDate.of(year, month, day);
  }

  /** `f"{d:%A} {d.day} {d:%B}"` in English: "Monday 14 December". */
  static spoken(date: string): string {
    const [, month, day] = date.split("-").map(Number) as [
      number,
      number,
      number,
    ];
    const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
    return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]}`;
  }

  private static daysIn(year: number, month: number): number {
    if (month === 2)
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
    return [4, 6, 9, 11].includes(month) ? 30 : 31;
  }
}
