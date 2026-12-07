import { describe, expect, it } from "bun:test";

import { defineSidebarConfig, fakeRuntime, probe } from "./tests/probe";

defineSidebarConfig();
const { useRadarSources } = await import("./useRadarSources");

describe("useRadarSources", () => {
  it("has no tickets and no notes before a tracker answers", () => {
    const { runtime } = fakeRuntime();
    const config = { clients: [], trackers: [] };
    const sources = probe(() =>
      useRadarSources(runtime, config, [], new Date("2026-10-19T09:00:00Z")),
    );
    expect(sources.tickets).toBeNull();
    expect(sources.notes).toEqual([]);
  });
});
