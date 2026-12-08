import { describe, expect, it } from "bun:test";

import { Settings } from "@atlas/starmap";

import { BrowserSettingsStore } from "./store";

describe("BrowserSettingsStore", () => {
  it("keeps settings and reads them back", () => {
    const kept = new Map<string, string>();
    const store = new BrowserSettingsStore(() => ({
      getItem: (k) => kept.get(k) ?? null,
      setItem: (k, v) => void kept.set(k, v),
    }));
    const chart = { ...Settings.defaults(), view: "chart" as const };
    store.save(chart);
    expect(Settings.parse(store.load())).toEqual(chart);
  });

  it("says nothing when storage is missing, blocked or holds rubbish", () => {
    const blocked = new BrowserSettingsStore(() => ({
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    }));
    expect(blocked.load()).toBeNull();
    expect(() => blocked.save(Settings.defaults())).not.toThrow();
    expect(new BrowserSettingsStore(() => undefined).load()).toBeNull();
    const rubbish = new BrowserSettingsStore(() => ({
      getItem: () => "{not json",
      setItem: () => undefined,
    }));
    expect(rubbish.load()).toBeNull();
  });
});
