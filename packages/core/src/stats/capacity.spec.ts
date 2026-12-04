import { describe, expect, test } from "bun:test";

import { StatCalendar } from "./calendar";
import { CapacityLog } from "./capacity";

/** One invented day log line; no figure comes from a real log. */
function line(date: string, hours: number, meetingHours = 0, valuePoints = 10) {
  return JSON.stringify({
    date,
    weekday: StatCalendar.weekday(date),
    done: 4,
    valuePoints,
    effortSum: 9,
    hours,
    meetingHours,
    catchUp: [],
  });
}

describe("CapacityLog", () => {
  test("skips lines that are not JSON or lack a field, and keeps the last line for a date", () => {
    const text = [
      line("2026-12-02", 8, 2),
      "{not json",
      JSON.stringify({ date: "2026-12-01" }),
      "",
      line("2026-12-01", 4),
      line("2026-12-02", 5, 1),
    ].join("\n");
    const days = CapacityLog.parse(text);
    expect(days.map((day) => day.date)).toEqual(["2026-12-01", "2026-12-02"]);
    expect(days[1]?.hours).toBe(5);
  });

  test("reads the last day, its yield and focus, and their means over days with hours", () => {
    const text = [
      line("2026-12-01", 5, 0, 10),
      line("2026-12-02", 0),
      line("2026-12-03", 10, 5, 40),
    ].join("\n");
    const summary = CapacityLog.summary(CapacityLog.parse(text));
    expect(summary.lastDay).toEqual({
      date: "2026-12-03",
      done: 4,
      xp: 40,
      ore: 9,
      hours: 10,
      meetingHours: 5,
    });
    expect(summary.yield).toEqual({ lastDay: 4, average30: 3 });
    expect(summary.focus).toEqual({ lastDay: 0.5, average30: 0.75 });
  });

  test("averages only the last 30 days with hours", () => {
    const text = Array.from({ length: 35 }, (_, i) =>
      line(StatCalendar.addDays("2026-10-01", i), 1, 0, i < 5 ? 100 : 2),
    ).join("\n");
    const summary = CapacityLog.summary(CapacityLog.parse(text));
    expect(summary.yield.average30).toBe(2);
  });

  test("gives nulls for an empty log, and null rates for a day without hours", () => {
    expect(CapacityLog.summary([])).toEqual({
      lastDay: null,
      yield: { lastDay: null, average30: null },
      focus: { lastDay: null, average30: null },
    });
    const idle = CapacityLog.summary(CapacityLog.parse(line("2026-12-01", 0)));
    expect(idle.yield).toEqual({ lastDay: null, average30: null });
  });
});
