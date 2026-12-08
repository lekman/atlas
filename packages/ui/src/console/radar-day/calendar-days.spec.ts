import { describe, expect, test } from "bun:test";

import { CalendarDays } from "./calendar-days";

const at = (day: number, h = 0, m = 0) => new Date(2026, 2, day, h, m);

describe("CalendarDays", () => {
  test("steps a day or a week at a time", () => {
    expect(CalendarDays.step(at(12, 9), "day", 1)).toEqual(at(13));
    expect(CalendarDays.step(at(12, 9), "day", -1)).toEqual(at(11));
    expect(CalendarDays.step(at(12, 9), "week", 1)).toEqual(at(19));
  });

  test("a day's week runs from its Monday to the next", () => {
    expect(CalendarDays.week(at(12, 9))).toEqual({ from: at(9), to: at(16) });
    expect(CalendarDays.week(at(15, 23))).toEqual({ from: at(9), to: at(16) });
    expect(CalendarDays.week(at(16))).toEqual({ from: at(16), to: at(23) });
  });

  test("a week starts at Monday's midnight when the Sunday's midnight is skipped by a clock change", () => {
    const zone = process.env.TZ;
    // On 4 November 2018 the clocks in São Paulo went from 00:00 straight to 01:00.
    process.env.TZ = "America/Sao_Paulo";
    try {
      const sunday = new Date(2018, 10, 4, 12);
      const { from, to } = CalendarDays.week(sunday);
      expect([from.getDate(), from.getHours(), from.getMinutes()]).toEqual([
        29, 0, 0,
      ]);
      expect([to.getDate(), to.getHours()]).toEqual([5, 0]);
      expect(CalendarDays.of(sunday, "week")[0]?.getHours()).toBe(0);
    } finally {
      process.env.TZ = zone;
    }
  });

  test("steps to the next day when that day's late evening is skipped", () => {
    const zone = process.env.TZ;
    // On 30 March 2024 the clocks in Nuuk skipped from 22:00 to 23:00 local
    // time, so a step that kept the hour 23:30 could land on 31 March.
    process.env.TZ = "America/Nuuk";
    try {
      const next = CalendarDays.step(new Date(2024, 2, 29, 23, 30), "day", 1);
      expect([next.getDate(), next.getHours()]).toEqual([30, 0]);
    } finally {
      process.env.TZ = zone;
    }
  });

  test("names days and times the same on every system", () => {
    expect(CalendarDays.name(at(12, 9))).toBe("Thu 12 Mar");
    expect(CalendarDays.longName(at(12, 9))).toBe("Thursday 12 March");
    expect(CalendarDays.time(at(12, 9, 5))).toBe("09:05");
    expect(CalendarDays.sameDay(at(12, 1), at(12, 23))).toBe(true);
  });
});
