/** Work done in a span: tasks done, XP (value points) and ore (effort points). */
export interface StatsTally {
  done: number;
  xp: number;
  ore: number;
}

/** One working day's ledger. */
export interface StatsDay {
  /** The day, as "2026-12-02". */
  date: string;
  done: number;
  xp: number;
  ore: number;
  hours: number;
  meetingHours: number;
}

/** A reading for the last working day beside its 30-day average; null where there is none. */
export interface StatsReading {
  lastDay: number | null;
  average30: number | null;
}

/**
 * The stats the map's cards show. It mirrors `MapStats` from `@atlas/core`,
 * which the server sends with the map; the view keeps its own copy so it
 * builds without the server.
 */
export interface MapStatsView {
  asOf: string;
  pilot: {
    level: number;
    xp: number;
    /** The XP the level starts at. */
    levelFloor: number;
    /** The XP the next level starts at. */
    levelCeiling: number;
    today: StatsTally;
    week: StatsTally;
    /** Working days in a row with a task done. */
    streak: number;
    lastDay: StatsDay | null;
    /** XP per hour. */
    yield: StatsReading;
    /** The share of the day outside meetings, from 0 to 1. */
    focus: StatsReading;
    /** Before this day, as "2026-11-01", the points come from estimated sizes; null when none are. */
    estimatedBefore: string | null;
  };
  systems: ReadonlyArray<{
    clientId: string;
    today: StatsTally;
    week: StatsTally;
    streak: number;
  }>;
}

/** One system's stats. */
export type SystemStats = MapStatsView["systems"][number];

/** The numbers on the stats cards, in words. */
export class StatsWords {
  /** How far through the level the XP is, from 0 to 1; a full bar when the level has no width. */
  static levelShare(pilot: MapStatsView["pilot"]): number {
    const width = pilot.levelCeiling - pilot.levelFloor;
    if (!(width > 0)) return 1;
    return Math.min(1, Math.max(0, (pilot.xp - pilot.levelFloor) / width));
  }

  /** A whole number with grouping, as "1,240". */
  static number(value: number): string {
    return Math.round(value).toLocaleString("en-GB");
  }

  /** A share as a whole percentage, as "72%", or "No reading". */
  static percent(share: number | null): string {
    return share === null ? "No reading" : `${Math.round(share * 100)}%`;
  }

  /** Focus, as "73% outside meetings", or "No reading". */
  static focus(share: number | null): string {
    return share === null
      ? "No reading"
      : `${StatsWords.percent(share)} outside meetings`;
  }

  /** XP per hour with one decimal, as "10.7 XP per hour", or "No reading". */
  static perHour(value: number | null): string {
    return value === null ? "No reading" : `${value.toFixed(1)} XP per hour`;
  }

  /** Tasks done, as "1 task done" or "3 tasks done". */
  static done(count: number): string {
    return `${StatsWords.number(count)} ${count === 1 ? "task" : "tasks"} done`;
  }

  /** Hours with at most one decimal, as "7.5 hours" or "1 hour". */
  static hours(value: number): string {
    const rounded = Math.round(value * 10) / 10;
    return `${rounded} ${rounded === 1 ? "hour" : "hours"}`;
  }

  /** The streak, as "1 day" or "5 days"; null with no streak, so nothing shows. */
  static streak(days: number): string | null {
    if (days < 1) return null;
    return `${StatsWords.number(days)} ${days === 1 ? "day" : "days"}`;
  }

  /** A day as "Wed 2 Dec"; the text as given when it is not a date. */
  static day(date: string): string {
    const at = new Date(`${date}T12:00:00Z`);
    if (Number.isNaN(at.getTime())) return date;
    return at
      .toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
      .replace(",", "");
  }

  /** The note on estimated points, as "Before 1 Nov the points are estimated"; null when none are. */
  static estimated(before: string | null): string | null {
    if (!before) return null;
    const day = StatsWords.day(before).replace(/^\w+ /, "");
    return `Before ${day} the points are estimated`;
  }

  /** The stats of one system, by client id; null with no system or none for it. */
  static system(
    stats: MapStatsView,
    clientId: string | null,
  ): SystemStats | null {
    if (!clientId) return null;
    return stats.systems.find((s) => s.clientId === clientId) ?? null;
  }
}
