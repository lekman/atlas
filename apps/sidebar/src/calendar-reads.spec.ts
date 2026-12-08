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
    const range = { from: new Date(2026, 9, 26), to: new Date(2026, 10, 2) };
    const later = CalendarReads.readFor(now, range);
    expect(later.outlookArgs).toMatchObject({
      afterDateTime: "2026-10-26",
      beforeDateTime: "2026-11-02",
    });
    expect(later.today).toBe("2026-10-22|2026-10-26|2026-11-02");
  });

  it("is ready once a calendar set up has answered, and at once with none set up", () => {
    const waiting = { data: null, failure: null };
    const answered = { data: [], failure: null };
    expect(
      CalendarReads.ready([
        { feed: waiting, on: true },
        { feed: waiting, on: false },
      ]),
    ).toBe(false);
    expect(
      CalendarReads.ready([
        { feed: answered, on: true },
        { feed: waiting, on: false },
      ]),
    ).toBe(true);
    expect(
      CalendarReads.ready([
        { feed: waiting, on: false },
        { feed: waiting, on: false },
      ]),
    ).toBe(true);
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
