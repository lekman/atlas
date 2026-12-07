import { describe, expect, it } from "bun:test";

import { CommanderDay } from "./commander-day";

const load = {
  verdict: "unknown",
  planned: 3,
  capacity: null,
  ratio: null,
  reason: "The log is too thin to say.",
};
const item = {
  id: "drill",
  title: "Run the drill",
  clientId: "halcyon",
  value: 5,
  effortSize: 3,
};

describe("CommanderDay", () => {
  it("reads a day with no version as version 1", () => {
    const day = CommanderDay.parse({ date: "2026-10-19" });
    expect(day).toEqual({ version: 1, date: "2026-10-19" });
  });

  it("refuses a day at a version it does not know", () => {
    expect(
      CommanderDay.safeParse({ version: 2, date: "2026-10-19" }).success,
    ).toBe(false);
  });

  it("accepts a brief whose capacity and ratio are unknown", () => {
    const day = CommanderDay.parse({
      version: 1,
      date: "2026-10-19",
      brief: {
        generatedAt: "2026-10-19T06:30:00Z",
        load,
        planned: [
          { ...item, position: 1, moveTo: null, why: "Due", state: "todo" },
        ],
      },
    });
    expect(day.brief?.load.capacity).toBeNull();
    expect(day.brief?.planned[0]).not.toHaveProperty("state");
  });

  it("drops every private part and every field it does not name", () => {
    const day = CommanderDay.parse({
      version: 1,
      date: "2026-10-19",
      links: { brief: "https://pages.example/brief" },
      brief: {
        generatedAt: "2026-10-19T06:30:00Z",
        load,
        planned: [],
        adminActions: [{ what: "An invoice", action: "Chase it" }],
        summary: "A summary that names money.",
      },
      wrap: {
        generatedAt: "2026-10-19T16:45:00Z",
        done: [item],
        moved: [],
        held: [],
        promiseKept: null,
        tomorrow: [],
        admin: { figures: [1] },
        summary: "A summary that names money.",
      },
    });
    const text = JSON.stringify(day);
    for (const word of ["links", "adminActions", "summary", "admin"])
      expect(text).not.toContain(`"${word}"`);
    expect(day.wrap?.done).toEqual([item]);
  });

  it("refuses a day that is not a date", () => {
    expect(CommanderDay.safeParse({ date: "Monday" }).success).toBe(false);
  });
});
