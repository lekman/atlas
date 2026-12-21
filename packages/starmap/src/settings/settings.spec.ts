import { describe, expect, it } from "bun:test";

import { Settings } from "./settings";

describe("Settings", () => {
  it("starts in 3D, on the director, at full pace and medium detail", () => {
    expect(Settings.parse(undefined)).toEqual(Settings.defaults());
    expect(Settings.defaults()).toMatchObject({
      view: "3d",
      camera: "auto",
      pace: 1,
      detail: "medium",
    });
  });

  it("keeps good fields and repairs bad ones one by one", () => {
    const read = Settings.parse({
      view: "chart",
      detail: "ultra",
      pace: 5,
      collapsed: ["log"],
      designs: { Billing: "ice", Depot: "moon" },
    });
    expect(read.view).toBe("chart");
    expect(read.detail).toBe("medium");
    expect(read.pace).toBe(1);
    expect(read.collapsed).toEqual(["log"]);
    expect(read.designs).toEqual(Settings.defaults().designs);
  });

  it("reads settings kept before the fleet options, with both off", () => {
    const older = { view: "chart", detail: "low", pace: 0.5, collapsed: [] };
    const read = Settings.parse(older);
    expect(read).toMatchObject({ view: "chart", detail: "low" });
    expect(read.groupByStatus).toBe(false);
    expect(read.hideIdle).toBe(false);
    expect(read.openComms).toBe(false);
    expect(
      Settings.parse({ groupByStatus: true, hideIdle: "yes", openComms: true }),
    ).toMatchObject({ groupByStatus: true, hideIdle: false, openComms: true });
  });

  it("reads settings kept before the stats cards, with stats shown", () => {
    expect(Settings.parse({ view: "chart" }).showStats).toBe(true);
    expect(Settings.parse({ showStats: false }).showStats).toBe(false);
    expect(Settings.parse({ showStats: "no" }).showStats).toBe(true);
  });

  it("clears beams after 24 hours unless told otherwise, and keeps no cleared beams", () => {
    expect(Settings.parse({ view: "chart" })).toMatchObject({
      clearBeamsAfter: 24,
      clearedBeams: [],
    });
    expect(Settings.parse({ clearBeamsAfter: null }).clearBeamsAfter).toBe(
      null,
    );
    expect(Settings.parse({ clearBeamsAfter: 6 }).clearBeamsAfter).toBe(6);
    expect(Settings.parse({ clearBeamsAfter: 12 }).clearBeamsAfter).toBe(24);
    expect(Settings.parse({ clearedBeams: ["a", 4] }).clearedBeams).toEqual([]);
    expect(Settings.parse({ clearedBeams: ["a-1"] }).clearedBeams).toEqual([
      "a-1",
    ]);
  });

  it("opens a held camera on auto, since the view it held is not kept", () => {
    expect(Settings.parse({ camera: "free" }).camera).toBe("auto");
  });

  it("drops a pin with no ship", () => {
    expect(Settings.parse({ camera: "pinned", pinned: null }).camera).toBe(
      "auto",
    );
    expect(Settings.parse({ camera: "pinned", pinned: "ship-1" }).camera).toBe(
      "pinned",
    );
  });

  it("draws no carrier unless one is set, and keeps a list of agent ids", () => {
    expect(Settings.defaults().carrierAgents).toEqual([]);
    expect(
      Settings.parse({ carrierAgents: ["invoices"] }).carrierAgents,
    ).toEqual(["invoices"]);
    expect(Settings.parse({ carrierAgents: "invoices" }).carrierAgents).toEqual(
      [],
    );
  });

  it("never throws on storage it does not recognise", () => {
    for (const saved of [null, "text", 42, [], { view: {} }])
      expect(() => Settings.parse(saved)).not.toThrow();
  });

  it("drops the legend, which is gone, from the collapsed panels and keeps the rest", () => {
    expect(
      Settings.parse({ collapsed: ["legend", "controls", "roster"] }).collapsed,
    ).toEqual(["controls", "roster"]);
  });

  it("leaves the XP window to the map's size until the reader chooses", () => {
    expect(Settings.parse({}).statsWindow).toBe("auto");
    expect(Settings.parse({ statsWindow: "open" }).statsWindow).toBe("open");
    expect(Settings.parse({ statsWindow: "wide" }).statsWindow).toBe("auto");
  });

  it("holds the pace between 0.2 and 1", () => {
    expect(Settings.pace(0.05)).toBe(0.2);
    expect(Settings.pace(0.5)).toBe(0.5);
    expect(Settings.pace(Number.NaN)).toBe(1);
  });
});
