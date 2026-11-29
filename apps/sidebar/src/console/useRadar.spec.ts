import { describe, expect, it } from "bun:test";

import { defineSidebarConfig, fakeRuntime, probe } from "./tests/probe";

defineSidebarConfig();
const { useRadar } = await import("./useRadar");

describe("useRadar", () => {
  it("opens on the meetings, with no tickets before a tracker answers", () => {
    const { runtime } = fakeRuntime();
    const config = { clients: [], trackers: [] };
    const radar = probe(() =>
      useRadar(runtime, config, [], new Date("2026-10-19T09:00:00Z")),
    );
    expect(radar.view).toBe("meetings");
    expect(radar.tickets).toBeNull();
    expect(radar.showTracked).toBe(false);
    expect(radar.notes).toEqual([]);
  });
});
