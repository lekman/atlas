import { describe, expect, it } from "bun:test";

import { sampleDataset } from "./dataset";
import { SampleCommanderDay } from "./commander-day";

describe("SampleCommanderDay", () => {
  it("has a brief and a stand-up in the morning, and no wrap", () => {
    const day = SampleCommanderDay.morning("2026-10-19");
    expect(day.brief?.planned).toHaveLength(4);
    expect(day.standup?.confirmed).toBe(true);
    expect(day.wrap).toBeUndefined();
  });

  it("adds the wrap in the evening", () => {
    const day = SampleCommanderDay.evening("2026-10-19");
    expect(day.wrap?.done.map((t) => t.id)).toEqual([
      "cut-over",
      "tls-slice-two",
    ]);
    expect(day.wrap?.moved[0]?.to).toBe("2026-10-20");
  });

  it("uses only tasks from the sample dataset", () => {
    const ids = new Set(sampleDataset.items.map((i) => i.id));
    const day = SampleCommanderDay.evening("2026-10-19");
    for (const task of day.brief?.planned ?? [])
      expect(ids.has(task.id)).toBe(true);
  });

  it("counts the next day across a month's end", () => {
    expect(SampleCommanderDay.nextDay("2026-10-31")).toBe("2026-11-01");
  });
});
