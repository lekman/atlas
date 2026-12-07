import { describe, expect, test } from "bun:test";

import { CalendarDays } from "./calendar-days";

const at = (day: number, h = 0, m = 0) => new Date(2026, 2, day, h, m);

describe("CalendarDays", () => {
  test("steps a day or a week at a time", () => {
    expect(CalendarDays.step(at(12, 9), "day", 1)).toEqual(at(13));
    expect(CalendarDays.step(at(12, 9), "day", -1)).toEqual(at(11));
    expect(CalendarDays.step(at(12, 9), "week", 1)).toEqual(at(19));
  });

  test("reads the next seven days and the whole week shown", () => {
    // Thursday 12 March: the week began on Monday 9 March.
    expect(CalendarDays.range(at(12, 9), at(12))).toEqual({
      from: at(9),
      to: at(19),
    });
    // The week after: from today to the Monday after it.
    expect(CalendarDays.range(at(12, 9), at(19))).toEqual({
      from: at(12),
      to: at(23),
    });
    // A week back: from its Monday to seven days from today.
    expect(CalendarDays.range(at(12, 9), at(5))).toEqual({
      from: at(2),
      to: at(19),
    });
    // On a Monday the two agree.
    expect(CalendarDays.range(at(9, 9), at(9))).toEqual({
      from: at(9),
      to: at(16),
    });
  });

  test("names days and times the same on every system", () => {
    expect(CalendarDays.name(at(12, 9))).toBe("Thu 12 Mar");
    expect(CalendarDays.longName(at(12, 9))).toBe("Thursday 12 March");
    expect(CalendarDays.time(at(12, 9, 5))).toBe("09:05");
    expect(CalendarDays.sameDay(at(12, 1), at(12, 23))).toBe(true);
  });
});
