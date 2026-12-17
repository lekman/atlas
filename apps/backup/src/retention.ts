const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** How long each kind of copy is kept. */
const HOURLY_FOR = 48 * HOUR;
const DAILY_FOR = 30 * DAY;
const MONTHLY_FOR = 366 * DAY;

/** Which copies to keep, worked out from their names alone. */
export class Retention {
  /** A snapshot's folder name: its time in UTC, such as `2026-12-17T11-06-45Z`. */
  static name(time: Date): string {
    return `${time.toISOString().slice(0, 19).replaceAll(":", "-")}Z`;
  }

  /** The time in a snapshot's name, or `undefined` for any other name. */
  static time(name: string): Date | undefined {
    const match = /^(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)Z$/.exec(name);
    if (!match) return undefined;
    const time = new Date(`${match[1]}T${match[2]}:${match[3]}:${match[4]}Z`);
    return Number.isNaN(time.getTime()) ? undefined : time;
  }

  /**
   * The snapshots to delete: after 48 hours the newest of each day stays,
   * and after 30 days none does. The newest snapshot of all always stays,
   * and a name that is not a snapshot's is never listed.
   */
  static expiredSnapshots(names: string[], now: Date): string[] {
    const known = names.filter((name) => Retention.time(name)).sort();
    const newestOfDay = new Map(known.map((name) => [name.slice(0, 10), name]));
    const newest = known.at(-1);
    return known.filter((name) => {
      const age = now.getTime() - (Retention.time(name)?.getTime() ?? 0);
      if (name === newest || age <= HOURLY_FOR) return false;
      return age > DAILY_FOR || newestOfDay.get(name.slice(0, 10)) !== name;
    });
  }

  /**
   * The off-site days to delete: each day stays for 30 days, then the first
   * of each month for a year. The newest always stays.
   */
  static expiredDays(days: string[], now: Date): string[] {
    const known = days.filter((day) => /^\d{4}-\d\d-\d\d$/.test(day)).sort();
    const firstOfMonth = new Map(
      [...known].reverse().map((day) => [day.slice(0, 7), day]),
    );
    const newest = known.at(-1);
    return known.filter((day) => {
      const age = now.getTime() - new Date(`${day}T00:00:00Z`).getTime();
      if (day === newest || age <= DAILY_FOR) return false;
      return age > MONTHLY_FOR || firstOfMonth.get(day.slice(0, 7)) !== day;
    });
  }
}
