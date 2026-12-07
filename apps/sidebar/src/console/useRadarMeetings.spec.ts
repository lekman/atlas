import { describe, expect, it } from "bun:test";

import { defineSidebarConfig, fakeRuntime, probe } from "./tests/probe";

defineSidebarConfig();
const { useRadarMeetings } = await import("./useRadarMeetings");

describe("useRadarMeetings", () => {
  it("merges the worklist's meetings from both reads once, with no failures", () => {
    const { runtime } = fakeRuntime();
    const config = { clients: [], trackers: [] };
    const meetings = probe(() =>
      useRadarMeetings(
        runtime,
        config,
        [
          {
            title: "Halcyon weekly sync",
            customer: "halcyon",
            band: "today",
            day: "2026-10-22",
            meeting: { start: "11:00", end: "11:30" },
          },
        ],
        new Date(2026, 9, 22, 9),
        { from: new Date(2026, 9, 19), to: new Date(2026, 9, 26) },
      ),
    );
    expect(meetings.events?.map((e) => e.title)).toEqual([
      "Halcyon weekly sync",
    ]);
    expect(meetings.errors).toEqual([]);
  });
});
