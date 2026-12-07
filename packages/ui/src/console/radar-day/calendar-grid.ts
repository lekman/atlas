import { CalendarDays } from "./calendar-days";
import type { RadarMeeting } from "./types";

/** A meeting placed on a day's column: its offset and height in per cent, and its lane when meetings overlap. */
export interface PlacedMeeting {
  meeting: RadarMeeting;
  top: number;
  height: number;
  lane: number;
  lanes: number;
  /** Shorter than three quarters of an hour, so its block shows one line. */
  short: boolean;
}

const minutes = (d: Date) => d.getHours() * 60 + d.getMinutes();
const round = (n: number) => Math.round(n * 100) / 100;
const DAY = 24 * 60;
/** The shortest a block is drawn, in minutes, so its one line of text fits. */
const SHORTEST = 30;

/**
 * Where a meeting's block is drawn, in minutes from midnight: at least
 * half an hour long, and moved up from midnight when it would run past
 * it, so a meeting at 23:50 is as readable as one at noon.
 */
const drawn = (part: { start: number; end: number }) => {
  const start = Math.min(part.start, DAY - SHORTEST);
  return { start, end: Math.max(part.end, start + SHORTEST) };
};

/** Lays out meetings on an hour grid, one column per day. */
export class CalendarGrid {
  /** Whether two times fall on the same local day. */
  static sameDay = CalendarDays.sameDay;
  /** The days the grid shows: the one day, or Monday to Sunday of its week. */
  static days = CalendarDays.of;
  /** A day as the grid heads it: "Thu 12 Mar". */
  static dayName = CalendarDays.name;
  /** A time in 24-hour form: "09:30". */
  static time = CalendarDays.time;

  /**
   * The part of a timed meeting that falls on one day, in minutes from
   * its midnight, or null when none does. A meeting that runs past
   * midnight shows on both days, each up to the day's edge.
   */
  static segment(
    m: RadarMeeting,
    day: Date,
  ): { start: number; end: number } | null {
    const d0 = new Date(day);
    d0.setHours(0, 0, 0, 0);
    const d1 = new Date(d0);
    d1.setDate(d0.getDate() + 1);
    if (m.allDay || m.start >= d1 || (m.end <= d0 && m.start < d0)) return null;
    const start = m.start <= d0 ? 0 : minutes(m.start);
    return { start, end: Math.max(start, m.end >= d1 ? DAY : minutes(m.end)) };
  }

  /** The first and last hour the grid shows: 8 to 18, widened to fit every timed meeting on the days shown. */
  static hours(
    meetings: readonly RadarMeeting[],
    days: readonly Date[],
  ): { from: number; to: number } {
    let from = 8;
    let to = 18;
    for (const d of days)
      for (const m of meetings) {
        const part = CalendarGrid.segment(m, d);
        if (!part) continue;
        const block = drawn(part);
        from = Math.min(from, Math.floor(block.start / 60));
        to = Math.max(to, Math.ceil(block.end / 60));
      }
    return { from, to: Math.min(24, to) };
  }

  /**
   * The timed meetings of one day, placed in the hours shown. Each block
   * is at least half an hour tall, so its label reads, and meetings whose
   * blocks overlap share the width in lanes, so none hides another.
   */
  static place(
    meetings: readonly RadarMeeting[],
    day: Date,
    hours: { from: number; to: number },
  ): PlacedMeeting[] {
    const span = (hours.to - hours.from) * 60;
    const shown = meetings
      .flatMap((meeting) => {
        const part = CalendarGrid.segment(meeting, day);
        return part
          ? [{ meeting, ...drawn(part), short: part.end - part.start < 45 }]
          : [];
      })
      .sort((a, b) => a.start - b.start || a.end - b.end);
    // Each block keeps its drawn end, in minutes, while the lanes are laid out.
    const placed: Array<PlacedMeeting & { end: number }> = [];
    let group: typeof placed = [];
    let groupEnd = 0;
    for (const m of shown) {
      if (m.start >= groupEnd) {
        group = [];
        groupEnd = 0;
      }
      const taken = new Set(
        group.filter((p) => p.end > m.start).map((p) => p.lane),
      );
      let lane = 0;
      while (taken.has(lane)) lane++;
      const top = Math.min(span, Math.max(0, m.start - hours.from * 60));
      const bottom = Math.min(span, m.end - hours.from * 60);
      const item = {
        meeting: m.meeting,
        top: round((top / span) * 100),
        height: round((Math.max(0, bottom - top) / span) * 100),
        lane,
        lanes: 1,
        short: m.short,
        end: m.end,
      };
      group.push(item);
      placed.push(item);
      groupEnd = Math.max(groupEnd, m.end);
      const lanes = Math.max(...group.map((p) => p.lane)) + 1;
      for (const p of group) p.lanes = lanes;
    }
    return placed.map(({ end: _end, ...p }) => p);
  }

  /** Where the now line sits in the hours shown, in per cent, or null outside them. */
  static nowAt(now: Date, hours: { from: number; to: number }): number | null {
    const at = minutes(now) - hours.from * 60;
    const span = (hours.to - hours.from) * 60;
    return at < 0 || at > span ? null : round((at / span) * 100);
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
