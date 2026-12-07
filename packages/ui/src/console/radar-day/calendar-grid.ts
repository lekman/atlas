import type { RadarMeeting } from "./types";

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

/** A meeting placed on a day's column: its offset and height in per cent, and its lane when meetings overlap. */
export interface PlacedMeeting {
  meeting: RadarMeeting;
  top: number;
  height: number;
  lane: number;
  lanes: number;
}

const minutes = (d: Date) => d.getHours() * 60 + d.getMinutes();
const round = (n: number) => Math.round(n * 100) / 100;

/** Lays out meetings on an hour grid, one column per day. */
export class CalendarGrid {
  /** Whether two times fall on the same local day. */
  static sameDay(a: Date, b: Date): boolean {
    return a.toDateString() === b.toDateString();
  }

  /** The days the grid shows: the one day, or Monday to Sunday of its week. */
  static days(now: Date, span: "day" | "week"): Date[] {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    if (span === "day") return [day];
    const monday = new Date(day);
    monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }

  /** The first and last hour the grid shows: 8 to 18, widened to fit every timed meeting. */
  static hours(meetings: readonly RadarMeeting[]): {
    from: number;
    to: number;
  } {
    let from = 8;
    let to = 18;
    for (const m of meetings) {
      if (m.allDay) continue;
      from = Math.min(from, m.start.getHours());
      to = Math.max(to, Math.ceil(minutes(m.end) / 60));
    }
    return { from, to: Math.min(24, to) };
  }

  /**
   * The timed meetings of one day, placed in the hours shown. Meetings that
   * overlap share the width in lanes, so none hides another.
   */
  static place(
    meetings: readonly RadarMeeting[],
    day: Date,
    hours: { from: number; to: number },
  ): PlacedMeeting[] {
    const span = (hours.to - hours.from) * 60;
    const today = meetings
      .filter((m) => !m.allDay && CalendarGrid.sameDay(m.start, day))
      .sort((a, b) => a.start.getTime() - b.start.getTime());
    const placed: PlacedMeeting[] = [];
    let group: PlacedMeeting[] = [];
    let groupEnd = 0;
    for (const meeting of today) {
      if (meeting.start.getTime() >= groupEnd) {
        group = [];
        groupEnd = 0;
      }
      const taken = new Set(
        group.filter((p) => p.meeting.end > meeting.start).map((p) => p.lane),
      );
      let lane = 0;
      while (taken.has(lane)) lane++;
      const start = Math.max(0, minutes(meeting.start) - hours.from * 60);
      const end = Math.min(span, minutes(meeting.end) - hours.from * 60);
      const item = {
        meeting,
        top: round((start / span) * 100),
        height: round((Math.max(15, end - start) / span) * 100),
        lane,
        lanes: 1,
      };
      group.push(item);
      placed.push(item);
      groupEnd = Math.max(groupEnd, meeting.end.getTime());
      const lanes = Math.max(...group.map((p) => p.lane)) + 1;
      for (const p of group) p.lanes = lanes;
    }
    return placed;
  }

  /** Where the now line sits in the hours shown, in per cent, or null outside them. */
  static nowAt(now: Date, hours: { from: number; to: number }): number | null {
    const at = minutes(now) - hours.from * 60;
    const span = (hours.to - hours.from) * 60;
    return at < 0 || at > span ? null : round((at / span) * 100);
  }

  /** A day as the grid heads it, "Thu 12 Mar", built by hand so every system's locale data says the same. */
  static dayName(d: Date): string {
    return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  }

  /** A time in 24-hour form: "09:30". */
  static time(d: Date): string {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  /** The next meeting that has not ended, or null. */
  static next(
    meetings: readonly RadarMeeting[],
    now: Date,
  ): RadarMeeting | null {
    return (
      [...meetings]
        .filter((m) => !m.allDay && m.end > now)
        .sort((a, b) => a.start.getTime() - b.start.getTime())[0] ?? null
    );
  }
}
