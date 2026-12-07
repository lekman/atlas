import { describe, expect, it } from "bun:test";
import type { CalendarEvent, WorkItem } from "@atlas/ui/sidebar";

import { RadarInputs } from "./radar-inputs";

const item = (fields: Partial<WorkItem>): WorkItem => ({
  title: "A task",
  customer: "halcyon",
  ...fields,
});

const event = (title: string, hour: number): CalendarEvent => ({
  client: "kestrel",
  via: "Google",
  title,
  start: new Date(Date.UTC(2026, 2, 12, hour)),
  end: new Date(Date.UTC(2026, 2, 12, hour + 1)),
  allDay: false,
});

describe("RadarInputs", () => {
  it("gives each database task's state, done when done, and leaves the rest out", () => {
    expect(
      RadarInputs.states([
        item({ ref: "db:1", state: "doing" }),
        item({ ref: "db:2", state: "review", done: true }),
        item({ ref: "db:3" }),
        item({ ref: "Dashboard.md#4", state: "doing" }),
        item({ state: "todo" }),
      ]),
    ).toEqual({ "1": "doing", "2": "done" });
  });

  it("closes a task of the order the loaded worklist no longer holds", () => {
    const items = [
      item({ ref: "db:1", state: "doing" }),
      item({ ref: "db:3" }),
    ];
    expect(RadarInputs.states(items, ["1", "3", "9"])).toEqual({
      "1": "doing",
      "9": "closed",
    });
    expect(RadarInputs.states([], ["9"])).toEqual({});
  });

  it("narrows the day's order and wrap to the clients kept", () => {
    const task = (id: string, clientId: string) => ({
      id,
      title: id,
      clientId,
      value: 1,
      effortSize: 1,
    });
    const day = {
      date: "2026-03-12",
      brief: {
        load: { verdict: "room" as const, planned: 2, capacity: 4, reason: "" },
        planned: [
          { ...task("a", "halcyon"), position: 1, moveTo: null, why: "" },
          { ...task("b", "kestrel"), position: 2, moveTo: null, why: "" },
        ],
      },
      wrap: {
        done: [task("a", "halcyon")],
        moved: [{ ...task("b", "kestrel"), from: null, to: "2026-03-13" }],
        held: [],
        promiseKept: null,
        tomorrow: [],
      },
    };
    const scoped = RadarInputs.scopeDay(day, (c) => c === "halcyon");
    expect(scoped?.brief?.planned.map((t) => t.id)).toEqual(["a"]);
    expect(scoped?.brief?.load).toEqual(day.brief.load);
    expect(scoped?.wrap?.done).toHaveLength(1);
    expect(scoped?.wrap?.moved).toEqual([]);
    expect(RadarInputs.scopeDay(null, () => true)).toBeNull();
  });

  it("turns events into meetings with ids that stay apart", () => {
    const meetings = RadarInputs.meetings([
      { ...event("Depot review", 9), who: 4, join: "https://example.com/j" },
      event("Depot review", 9),
      event("Stand-up", 10),
    ]);
    expect(meetings.map((m) => m.id)).toEqual([
      "kestrel|2026-03-12T09:00:00.000Z|Depot review",
      "kestrel|2026-03-12T09:00:00.000Z|Depot review|1",
      "kestrel|2026-03-12T10:00:00.000Z|Stand-up",
    ]);
    expect(meetings[0]).toMatchObject({
      who: 4,
      join: "https://example.com/j",
      where: null,
    });
    expect(meetings[1]).not.toHaveProperty("who");
  });
});
