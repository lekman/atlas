import { describe, expect, test } from "bun:test";

import type { RadarTicket } from "../radar";
import { TicketLanes } from "./ticket-lanes";

const ticket = (
  key: string,
  status: string | null,
  updated: string | null,
  system: RadarTicket["system"] = "jira",
): RadarTicket => ({
  system,
  client: "halcyon",
  key,
  title: key,
  url: null,
  status,
  priority: null,
  updated,
  task: null,
});

describe("TicketLanes", () => {
  test("puts each ticket in the lane of its status, newest first", () => {
    const lanes = TicketLanes.of([
      ticket("A-1", "To Do", "2026-03-10"),
      ticket("A-2", "In Progress", "2026-03-11"),
      ticket("A-3", "Blocked", "2026-03-09"),
      ticket("A-4", "Done", "2026-03-08"),
      ticket("A-5", null, "2026-03-12"),
      ticket("A-6", "Working on it", "2026-03-07", "monday"),
    ]);
    expect(lanes.map((l) => [l.heading, l.tickets.map((t) => t.key)])).toEqual([
      ["Not started", ["A-5", "A-1"]],
      ["In progress", ["A-2", "A-6"]],
      ["Blocked", ["A-3"]],
      ["Done", ["A-4"]],
    ]);
  });

  test("counts tickets per tracker", () => {
    expect(
      TicketLanes.perSystem([
        ticket("A-1", null, null),
        ticket("A-2", null, null),
        ticket("B-1", null, null, "github"),
      ]),
    ).toBe("Jira 2 · GitHub 1");
  });
});
