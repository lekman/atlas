import { describe, expect, test } from "bun:test";

import { StatCalendar } from "./calendar";

describe("StatCalendar", () => {
  test("reads the day an instant falls on in a time zone", () => {
    const lateEvening = new Date("2026-12-03T23:30:00Z");
    expect(StatCalendar.dayIn(lateEvening, "UTC")).toBe("2026-12-03");
    expect(StatCalendar.dayIn(lateEvening, "Europe/Stockholm")).toBe(
      "2026-12-04",
    );
  });

  test("steps days across a month and a daylight saving change", () => {
    expect(StatCalendar.addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(StatCalendar.addDays("2026-10-26", -2)).toBe("2026-10-24");
  });

  test("starts a week on Monday and skips the weekend between working days", () => {
    expect(StatCalendar.weekday("2026-12-03")).toBe(4);
    expect(StatCalendar.weekday("2026-12-06")).toBe(7);
    expect(StatCalendar.weekStart("2026-12-06")).toBe("2026-11-30");
    expect(StatCalendar.weekStart("2026-11-30")).toBe("2026-11-30");
    expect(StatCalendar.previousWorkingDay("2026-11-30")).toBe("2026-11-27");
    expect(StatCalendar.workingDayOnOrBefore("2026-12-05")).toBe("2026-12-04");
    expect(StatCalendar.workingDayOnOrBefore("2026-12-04")).toBe("2026-12-04");
    expect(StatCalendar.isWorkingDay("2026-12-05")).toBe(false);
  });
});
