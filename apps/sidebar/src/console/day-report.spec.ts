// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { SampleCommanderDay } from "@atlas/fixtures";

import { DayReportReader } from "./day-report";

const evening = SampleCommanderDay.evening("2026-10-19");

describe("DayReportReader", () => {
  it("reads every part of a day the cards can draw", () => {
    const day = DayReportReader.read(JSON.parse(JSON.stringify(evening)));
    expect(day?.brief?.planned).toHaveLength(4);
    expect(day?.standup?.virtue).toBe("courage");
    expect(day?.wrap?.done).toHaveLength(2);
  });

  it("drops a part in a shape the cards do not know, and keeps the rest", () => {
    const day = DayReportReader.read({
      ...evening,
      wrap: { ...evening.wrap, done: [{ id: "x" }] },
    });
    expect(day?.wrap).toBeUndefined();
    expect(day?.brief).toBeDefined();
  });

  it("drops a part whose words or days are not ones the cards know", () => {
    const brief = evening.brief!;
    const odd = DayReportReader.read({
      ...evening,
      brief: { ...brief, load: { ...brief.load, verdict: "__proto__" } },
      standup: { ...evening.standup, virtue: "speed" },
      wrap: {
        ...evening.wrap,
        moved: [{ ...evening.wrap!.moved[0], to: "2026-02-30" }],
      },
    });
    expect(odd).toBeNull();
    const moved = DayReportReader.read({
      ...evening,
      brief: {
        ...brief,
        planned: [{ ...brief.planned[0], moveTo: "not-a-date" }],
      },
    });
    expect(moved?.brief).toBeUndefined();
    expect(moved?.standup).toBeDefined();
  });

  it("gives null for no day, a day with no date, or a day with nothing to show", () => {
    for (const value of [
      null,
      "day",
      [],
      { brief: evening.brief },
      { date: "2026-10-19" },
    ])
      expect(DayReportReader.read(value)).toBeNull();
  });
});
