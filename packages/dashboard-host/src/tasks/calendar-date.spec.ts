import { describe, expect, test } from "bun:test";
import { CalendarDate } from "./calendar-date";

describe("CalendarDate", () => {
  test("builds a date only when Python's date() would", () => {
    expect(CalendarDate.of(2028, 2, 29)).toBe("2028-02-29");
    expect(CalendarDate.of(2026, 2, 29)).toBeNull();
    expect(CalendarDate.of(2026, 4, 31)).toBeNull();
    expect(CalendarDate.of(2026, 13, 1)).toBeNull();
    expect(CalendarDate.of(2026, 1, 0)).toBeNull();
  });

  test("reads only YYYY-MM-DD, as Python 3.9 does", () => {
    expect(CalendarDate.fromIso("2026-12-11")).toBe("2026-12-11");
    expect(CalendarDate.fromIso("2026-12-11T10:00")).toBeNull();
    expect(CalendarDate.fromIso("20261211")).toBeNull();
    expect(CalendarDate.fromIso("2026-02-30")).toBeNull();
    expect(CalendarDate.fromIso("0000-01-01")).toBeNull();
    expect(CalendarDate.fromIso(20261211)).toBeNull();
  });

  test("speaks a date in English", () => {
    expect(CalendarDate.spoken("2026-12-14")).toBe("Monday 14 December");
    expect(CalendarDate.spoken("2027-01-01")).toBe("Friday 1 January");
  });
});
