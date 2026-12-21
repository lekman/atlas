// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Settings } from "@atlas/starmap";

import { Screen } from "./screen";

describe("Screen", () => {
  it("opens with what was kept, or the defaults, with pills and low detail on a narrow screen", () => {
    const chart = { ...Settings.defaults(), view: "chart" };
    expect(Screen.initial(chart, true).view).toBe("chart");
    expect(Screen.initial(null, false)).toEqual(Settings.defaults());
    const phone = Screen.initial(null, true);
    expect(phone.collapsed).toHaveLength(3);
    expect(phone.detail).toBe("low");
  });

  it("collapses and expands a panel, and follows a ship or none", () => {
    const once = Screen.toggle(Settings.defaults(), "controls");
    expect(once.collapsed).toContain("controls");
    expect(Screen.toggle(once, "controls").collapsed).not.toContain("controls");
    expect(Screen.follow(Settings.defaults(), "a")).toMatchObject({
      camera: "pinned",
      pinned: "a",
    });
    expect(Screen.follow(Settings.defaults(), null)).toMatchObject({
      camera: "auto",
      pinned: null,
    });
  });

  it("follows a beam's ship in 3D view, and changes nothing in Chart view or when it already follows", () => {
    expect(Screen.followBeam(Settings.defaults(), "a")).toMatchObject({
      camera: "pinned",
      pinned: "a",
    });
    const chart = { ...Settings.defaults(), view: "chart" as const };
    expect(Screen.followBeam(chart, "a")).toBeNull();
    const following = Screen.follow(Settings.defaults(), "a");
    expect(Screen.followBeam(following, "a")).toBeNull();
  });

  it("holds the camera when the reader moves the 3D view on auto, and nowhere else", () => {
    const auto = Settings.defaults();
    expect(Screen.hold(auto)).toMatchObject({ camera: "free" });
    expect(Screen.hold({ ...auto, view: "chart" })).toBeNull();
    expect(Screen.hold(Screen.follow(auto, "a"))).toBeNull();
    const free = Screen.hold(auto)!;
    expect(Screen.hold(free)).toBeNull();
    expect(Screen.follow(free, null)).toMatchObject({
      camera: "auto",
      pinned: null,
    });
    expect(Screen.follow(free, "a")).toMatchObject({ camera: "pinned" });
    expect(Screen.follow(Screen.follow(free, "a"), null)).toMatchObject({
      camera: "auto",
    });
  });
  it("puts a held camera back on auto when its place or its view is gone", () => {
    const free = Screen.hold(Settings.defaults())!;
    expect(Screen.release(free)).toMatchObject({ camera: "auto" });
    expect(Screen.release(Settings.defaults())).toBeNull();
    expect(Screen.view(free, "chart")).toMatchObject({
      view: "chart",
      camera: "auto",
    });
    expect(Screen.view(free, "3d")).toBe(free);
    const pinned = Screen.follow(Settings.defaults(), "a");
    expect(Screen.view(pinned, "chart")).toMatchObject({ camera: "pinned" });
  });
});
