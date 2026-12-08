import { describe, expect, test } from "bun:test";

import { CalendarGrid } from "./calendar-grid";
import type { RadarMeeting } from "./types";

const at = (day: number, h: number, m = 0) => new Date(2026, 2, day, h, m);
const meeting = (
  id: string,
  start: Date,
  end: Date,
  allDay = false,
): RadarMeeting => ({
  id,
  client: "halcyon",
  title: id,
  start,
  end,
  allDay,
});

describe("CalendarGrid", () => {
  test("a week is Monday to Sunday of the day's week", () => {
    const days = CalendarGrid.days(at(12, 9, 40), "week");
    expect(days.map((d) => d.getDate())).toEqual([9, 10, 11, 12, 13, 14, 15]);
    expect(CalendarGrid.days(at(15, 9), "week")[0]?.getDate()).toBe(9);
    expect(CalendarGrid.days(at(12, 9), "day").map((d) => d.getDate())).toEqual(
      [12],
    );
  });

  test("the hours widen to fit early and late meetings, and ignore all-day ones", () => {
    const days = [at(12, 0)];
    expect(CalendarGrid.hours([], days)).toEqual({ from: 8, to: 18 });
    expect(
      CalendarGrid.hours(
        [
          meeting("early", at(12, 7, 30), at(12, 8)),
          meeting("late", at(12, 18), at(12, 19, 15)),
          meeting("holiday", at(12, 0), at(13, 0), true),
          meeting("another day", at(13, 5), at(13, 6)),
        ],
        days,
      ),
    ).toEqual({ from: 7, to: 20 });
  });

  test("places a meeting by its start and length", () => {
    const [placed] = CalendarGrid.place(
      [meeting("m", at(12, 9), at(12, 10))],
      at(12, 0),
      { from: 8, to: 18 },
    );
    expect(placed).toMatchObject({ top: 10, height: 10, lane: 0, lanes: 1 });
  });

  test("overlapping meetings share the width; the next free one does not", () => {
    const placed = CalendarGrid.place(
      [
        meeting("a", at(12, 9), at(12, 10)),
        meeting("b", at(12, 9, 30), at(12, 10, 30)),
        meeting("c", at(12, 11), at(12, 12)),
        meeting("other day", at(13, 9), at(13, 10)),
      ],
      at(12, 0),
      { from: 8, to: 18 },
    );
    expect(placed.map((p) => [p.meeting.id, p.lane, p.lanes])).toEqual([
      ["a", 0, 2],
      ["b", 1, 2],
      ["c", 0, 1],
    ]);
  });

  test("a short meeting is drawn half an hour tall, and the next one moves beside it", () => {
    const placed = CalendarGrid.place(
      [
        meeting("a", at(12, 9), at(12, 9, 10)),
        meeting("b", at(12, 9, 10), at(12, 9, 20)),
      ],
      at(12, 0),
      { from: 8, to: 18 },
    );
    expect(placed[0]?.height).toBe(5);
    expect(placed[0]?.short).toBe(true);
    expect(placed.map((p) => [p.lane, p.lanes])).toEqual([
      [0, 2],
      [1, 2],
    ]);
  });

  test("a short meeting before midnight keeps its half hour, moved up from the edge", () => {
    const late = meeting("late", at(12, 23, 50), at(13, 0));
    const other = meeting("other", at(12, 23, 30), at(12, 23, 40));
    expect(CalendarGrid.hours([late], [at(12, 0)])).toEqual({
      from: 8,
      to: 24,
    });
    // Both are drawn 23:30 to midnight, so they share the width.
    const placed = CalendarGrid.place([late, other], at(12, 0), {
      from: 8,
      to: 24,
    });
    const byId = new Map(placed.map((p) => [p.meeting.id, p]));
    expect(byId.get("late")).toMatchObject({
      top: 96.88,
      height: 3.13,
      lanes: 2,
    });
    expect(byId.get("other")).toMatchObject({
      top: 96.88,
      height: 3.13,
      lanes: 2,
    });
    expect(new Set(placed.map((p) => p.lane))).toEqual(new Set([0, 1]));
  });

  test("a meeting past midnight shows on both days, each part up to the edge", () => {
    const late = meeting("late", at(12, 23), at(13, 1));
    expect(CalendarGrid.hours([late], [at(12, 0)])).toEqual({
      from: 8,
      to: 24,
    });
    expect(CalendarGrid.hours([late], [at(13, 0)])).toEqual({
      from: 0,
      to: 18,
    });
    const [first] = CalendarGrid.place([late], at(12, 0), { from: 8, to: 24 });
    expect(first).toMatchObject({ top: 93.75, height: 6.25 });
    const [second] = CalendarGrid.place([late], at(13, 0), { from: 0, to: 18 });
    expect(second).toMatchObject({ top: 0 });
    expect(CalendarGrid.place([late], at(14, 0), { from: 8, to: 18 })).toEqual(
      [],
    );
    expect(
      CalendarGrid.segment(
        meeting("ends at midnight", at(12, 22), at(13, 0)),
        at(13, 0),
      ),
    ).toBeNull();
  });

  test("the now line is placed only inside the hours shown", () => {
    expect(CalendarGrid.nowAt(at(12, 13), { from: 8, to: 18 })).toBe(50);
    expect(CalendarGrid.nowAt(at(12, 7), { from: 8, to: 18 })).toBeNull();
    expect(CalendarGrid.nowAt(at(12, 19), { from: 8, to: 18 })).toBeNull();
  });

  test("says times in 24-hour form and finds the next meeting", () => {
    expect(CalendarGrid.time(at(12, 9, 5))).toBe("09:05");
    expect(CalendarGrid.dayName(at(12, 9))).toBe("Thu 12 Mar");
    const list = [
      meeting("past", at(12, 8), at(12, 9)),
      meeting("next", at(12, 13), at(12, 14)),
      meeting("later", at(12, 15), at(12, 16)),
    ];
    expect(CalendarGrid.next(list, at(12, 9, 40))?.id).toBe("next");
    expect(CalendarGrid.next(list, at(12, 17))).toBeNull();
  });
});
