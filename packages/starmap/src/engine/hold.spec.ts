import { describe, expect, it } from "bun:test";

import type { Pose } from "../camera";
import { Settings } from "../settings";
import { CameraHold } from "./hold";

const free = { ...Settings.defaults(), camera: "free" } as const;
const pose: Pose = { position: [1, 2, 3], target: [0, 0, 0], fov: 50 };

describe("CameraHold", () => {
  it("freezes a free camera only after the reader moved it, as not after a reload", () => {
    const hold = new CameraHold();
    expect(hold.wants(free)).toBe(false);
    hold.grab();
    expect(hold.wants(free)).toBe(true);
    expect(hold.wants({ ...free, camera: "auto" })).toBe(false);
  });

  it("freezes a pose once, and keeps it while the settings keep it", () => {
    const hold = new CameraHold();
    hold.grab();
    expect(hold.freeze(pose, null)).toBe(true);
    expect(hold.freeze(pose, null)).toBe(false);
    expect(hold.check(free)).toBe(false);
    expect(hold.pose).toBe(pose);
    expect(hold.wants(free)).toBe(true);
  });

  it("ends with another scope, Chart view or another camera mode, and needs a new move after", () => {
    const ends = [
      { ...free, scope: "halcyon" },
      { ...free, view: "chart" },
      { ...free, camera: "auto" },
    ] as const;
    for (const settings of ends) {
      const hold = new CameraHold();
      hold.grab();
      hold.freeze(pose, null);
      expect(hold.check(settings)).toBe(true);
      expect(hold.pose).toBeNull();
      expect(hold.wants(free)).toBe(false);
      expect(hold.check(settings)).toBe(false);
    }
  });
});
