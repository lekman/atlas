import { describe, expect, it } from "bun:test";
import type { CalendarEvent } from "@atlas/ui/sidebar";

import { defineSidebarConfig, fakeRuntime, probe } from "./console/tests/probe";

defineSidebarConfig();
const { useCalendar } = await import("./useCalendar");

const sync: CalendarEvent = {
  client: "halcyon",
  via: "Worklist",
  title: "Halcyon weekly sync",
  start: new Date(2026, 9, 19, 11),
  end: new Date(2026, 9, 19, 11, 30),
  allDay: false,
};

describe("useCalendar", () => {
  it("with no calendar set up, gives the other sources' meetings at once, for any range", () => {
    const { runtime } = fakeRuntime();
    const config = { clients: [], trackers: [] };
    const now = new Date(2026, 9, 22, 9);
    for (const range of [
      undefined,
      { from: new Date(2026, 9, 19), to: new Date(2026, 9, 29) },
    ]) {
      const calendar = probe(() =>
        useCalendar(runtime, config, null, now, [sync], range),
      );
      expect(calendar.events?.map((e) => e.title)).toEqual([
        "Halcyon weekly sync",
      ]);
      expect(calendar.errors).toEqual([]);
      expect(calendar.usingSamples).toBe(false);
    }
  });
});
