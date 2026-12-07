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
