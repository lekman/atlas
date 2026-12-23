import { describe, expect, it } from "bun:test";
import { SectionMemory } from "@atlas/ui/console/section-memory";

import {
  defineSidebarConfig,
  fakeRuntime,
  probe,
  withStorage,
} from "./tests/probe";

defineSidebarConfig();
const { useConsole } = await import("./useConsole");

const config = {
  clients: [{ key: "kestrel", name: "Kestrel Freight", slot: 1 }],
  trackers: [],
};
const now = new Date("2026-10-19T09:00:00Z");

describe("useConsole", () => {
  it("opens on the section the reader left open, with nothing open in it", async () => {
    const { runtime } = fakeRuntime();
    await withStorage(
      () => {
        const state = probe(() => useConsole(runtime, config, now));
        expect(state.section).toBe("log");
        expect(state.detail).toBeNull();
        expect(state.scope.picking).toBe(false);
        expect(state.frame.settingsOpen).toBe(false);
      },
      { "atlas.console.section": "log" },
    );
  });

  it("opens on Missions where nothing is kept, and on the section it is given", () => {
    const { runtime } = fakeRuntime();
    expect(SectionMemory.read()).toBe("missions");
    expect(probe(() => useConsole(runtime, config, now)).section).toBe(
      "missions",
    );
    expect(probe(() => useConsole(runtime, config, now, "log")).section).toBe(
      "log",
    );
  });
});

describe("useConsole without Beam", () => {
  it("opens on Missions when the reader last left Beam open", async () => {
    const { runtime } = fakeRuntime();
    await withStorage(
      () => {
        expect(probe(() => useConsole(runtime, config, now)).section).toBe(
          "missions",
        );
      },
      { "atlas.console.section": "beam" },
    );
  });
});
