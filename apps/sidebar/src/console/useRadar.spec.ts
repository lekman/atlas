import { describe, expect, it } from "bun:test";

import { defineSidebarConfig, fakeRuntime, probe } from "./tests/probe";

defineSidebarConfig();
const { useRadar } = await import("./useRadar");

describe("useRadar", () => {
  it("opens on the day, with the span left to the calendar and nothing picked", () => {
    const { runtime } = fakeRuntime();
    const config = { clients: [], trackers: [] };
    const radar = probe(() =>
      useRadar(
        runtime,
        config,
        [
          {
            ref: "db:7",
            title: "Ship it",
            customer: "halcyon",
            state: "doing",
          },
        ],
        new Date("2026-10-19T09:00:00Z"),
        true,
      ),
    );
    expect(radar.area).toBe("day");
    expect(radar.span).toBeNull();
    expect(radar.picked).toBeNull();
    expect(radar.calendarDay).toEqual(new Date("2026-10-19T09:00:00Z"));
    expect(radar.states).toEqual({ "7": "doing" });
    expect(radar.meetings).toEqual([]);
    expect(radar.finance).toBeNull();
    expect(radar.day).toBeNull();
  });
});
