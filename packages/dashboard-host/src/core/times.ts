/**
 * Times written as the Python host wrote them, from a time the caller gives.
 * Python's isoformat() writes microseconds, or no fraction at all when they
 * are zero; a JavaScript Date holds milliseconds, so the last three digits
 * are always zero.
 */
export class Times {
  /** `datetime.now(timezone.utc).isoformat()`: 2026-12-11T21:03:04.123000+00:00. */
  static iso(now: Date): string {
    const milliseconds = now.getUTCMilliseconds();
    const fraction = milliseconds
      ? `.${String(milliseconds).padStart(3, "0")}000`
      : "";
    return `${Times.seconds(now)}${fraction}+00:00`;
  }

  /** `isoformat(timespec="seconds")` in UTC: 2026-12-11T21:03:04+00:00. */
  static isoSeconds(now: Date): string {
    return `${Times.seconds(now)}+00:00`;
  }

  /** The same with "Z" for "+00:00": 2026-12-11T21:03:04Z. */
  static isoZ(now: Date): string {
    return `${Times.seconds(now)}Z`;
  }

  /** `datetime.now().date().isoformat()`: the date on this machine's own clock. */
  static localDate(now: Date): string {
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
  }

  /** A date (YYYY-MM-DD) moved by a number of days. */
  static addDays(date: string, days: number): string {
    const at = new Date(`${date}T00:00:00Z`);
    at.setUTCDate(at.getUTCDate() + days);
    return at.toISOString().slice(0, 10);
  }

  /** Python's weekday(): Monday is 0 and Sunday 6. */
  static weekday(date: string): number {
    return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  }

  /** The next day after `date` that is not a Saturday or a Sunday. */
  static nextWorkingDay(date: string): string {
    let next = Times.addDays(date, 1);
    while (Times.weekday(next) >= 5) next = Times.addDays(next, 1);
    return next;
  }

  /** Seconds since 1970 for an ISO time, as `datetime.fromisoformat(t.replace("Z", "+00:00")).timestamp()`. */
  static epochSeconds(iso: string): number {
    return Date.parse(iso) / 1000;
  }

  private static seconds(now: Date): string {
    return now.toISOString().slice(0, 19);
  }
}
