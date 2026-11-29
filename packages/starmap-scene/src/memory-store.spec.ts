import { describe, expect, it } from "bun:test";

import { Settings } from "@atlas/starmap";

import { MemorySettingsStore } from "./memory-store";

describe("MemorySettingsStore", () => {
  it("keeps a copy, and starts from what it is given", () => {
    const store = new MemorySettingsStore();
    expect(store.load()).toBeNull();
    const settings = { ...Settings.defaults(), pace: 0.5 };
    store.save(settings);
    settings.pace = 0.2;
    expect(Settings.parse(store.load()).pace).toBe(0.5);
    expect(new MemorySettingsStore({ view: "chart" }).load()).toEqual({
      view: "chart",
    });
  });
});
