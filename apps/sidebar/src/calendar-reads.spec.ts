import { describe, expect, it } from "bun:test";

import { CalendarReads } from "./calendar-reads";

describe("CalendarReads", () => {
  it("reads the next seven days, or the range given, and keys the watches on both", () => {
    const now = new Date(2026, 9, 22, 9);
    const week = CalendarReads.readFor(now);
    expect(week.googleArgs).toMatchObject({
      startTime: new Date(2026, 9, 22).toISOString(),
      endTime: new Date(2026, 9, 29).toISOString(),
      pageSize: 100,
    });
    expect(week.outlookArgs).toMatchObject({
      afterDateTime: "2026-10-22",
      beforeDateTime: "2026-10-29",
      limit: 25,
    });
    expect(week.today).toBe("2026-10-22|2026-10-22|2026-10-29");
    const range = { from: new Date(2026, 9, 19), to: new Date(2026, 10, 2) };
    const wider = CalendarReads.readFor(now, range);
    expect(wider.googleArgs.pageSize).toBe(200);
    expect(wider.outlookArgs.limit).toBe(50);
    expect(wider.today).toBe("2026-10-22|2026-10-19|2026-11-02");
  });

  it("counts a calendar as answered once it gave events or failed, or when it is not set up", () => {
    const waiting = { data: null, failure: null };
    expect(CalendarReads.answered(waiting, true)).toBe(false);
    expect(CalendarReads.answered(waiting, false)).toBe(true);
    expect(CalendarReads.answered({ data: [], failure: null }, true)).toBe(
      true,
    );
  });

  it("says a failure with its calendar's label, and only warns while a connector is away", () => {
    expect(CalendarReads.errorOf(null, "Work", "Google Calendar")).toBeNull();
    const away = CalendarReads.errorOf(
      { code: "server_unavailable", message: "" },
      "Work",
      "Google Calendar",
    );
    expect(away?.tone).toBe("warn");
    expect(away?.text.startsWith("Work: ")).toBe(true);
    expect(
      CalendarReads.errorOf(
        { code: "tool_error", message: "bad" },
        "Work",
        "Google Calendar",
      )?.tone,
    ).toBe("err");
    expect(CalendarReads.errors(null, undefined, "Microsoft 365")).toEqual([]);
  });
});
