// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Settings } from "@atlas/starmap";
import { MemorySettingsStore } from "@atlas/starmap-scene";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { StarMapSettingsStore } from "./designs";
import { useStarMapSettings } from "./useStarMapSettings";

/** Runs the hook once over `store`, as a first render on the server does. */
const firstRender = (store: MemorySettingsStore) => {
  let out: ReturnType<typeof useStarMapSettings> | undefined;
  function Probe() {
    out = useStarMapSettings();
    return null;
  }
  renderToStaticMarkup(
    createElement(
      StarMapSettingsStore.Provider,
      { value: store },
      createElement(Probe),
    ),
  );
  return out!;
};

describe("useStarMapSettings", () => {
  it("opens on what the store kept, filling in what it lacks", () => {
    const store = new MemorySettingsStore({ view: "chart", hideIdle: true });
    const [settings] = firstRender(store);
    expect(settings.view).toBe("chart");
    expect(settings.hideIdle).toBe(true);
    expect(settings.groupByStatus).toBe(false);
  });

  it("keeps each change in the store, where the other screen reads it", () => {
    const store = new MemorySettingsStore();
    const [settings, change] = firstRender(store);
    change({ ...settings, groupByStatus: true, detail: "high" });
    expect(Settings.parse(store.load())).toMatchObject({
      groupByStatus: true,
      detail: "high",
    });
    expect(firstRender(store)[0].groupByStatus).toBe(true);
  });
});
