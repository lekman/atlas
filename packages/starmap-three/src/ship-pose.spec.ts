import { describe, expect, it } from "bun:test";
import { Vector3 } from "three";

import { ShipModel } from "./ship-model";
import { FORWARD, ShipPose } from "./ship-pose";

const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;
const ship = (over: object = {}) => ({
  id: "a",
  name: "A",
  systemId: "s",
  position: [1, 2, 3] as const,
  mode: "transit" as const,
  status: "running" as const,
  laser: null,
  rock: null,
  heading: [1, 0, 0] as const,
  thrust: 1,
  kind: "agent" as const,
  ...over,
});

describe("ShipPose", () => {
  it("points the nose along the heading and burns the plume with thrust", () => {
    const parts = ShipModel.build("a", 1);
    ShipPose.apply(
      parts,
      ship(),
      { thrust: 0, phase: 0, fresh: true },
      1 / 60,
      0,
      false,
      palette,
    );
    const nose = FORWARD.clone().applyQuaternion(parts.group.quaternion);
    expect(nose.distanceTo(new Vector3(1, 0, 0))).toBeLessThan(1e-6);
    const motion = { thrust: 0, phase: 0, fresh: false };
    for (let i = 0; i < 300; i++)
      ShipPose.apply(parts, ship(), motion, 1 / 60, i / 60, false, palette);
    expect(motion.thrust).toBeGreaterThan(0.9);
    expect(parts.plume.visible).toBe(true);
  });

  it("lights the beacon and the ring while it needs the reader, still under reduced motion", () => {
    const parts = ShipModel.build("a", 1);
    const waiting = ship({ status: "waiting", thrust: 0 });
    ShipPose.apply(
      parts,
      waiting,
      { thrust: 0, phase: 0, fresh: true },
      1 / 60,
      3,
      true,
      palette,
    );
    const scale = parts.ring.scale.x;
    ShipPose.apply(
      parts,
      waiting,
      { thrust: 0, phase: 0, fresh: false },
      1 / 60,
      7,
      true,
      palette,
    );
    expect(parts.beacon.material.opacity).toBe(0.9);
    expect(parts.ring.material.opacity).toBeGreaterThan(0);
    expect(parts.ring.scale.x).toBe(scale);
    ShipPose.apply(
      parts,
      ship(),
      { thrust: 0, phase: 0, fresh: false },
      1 / 60,
      7,
      true,
      palette,
    );
    expect(parts.ring.material.opacity).toBe(0);
  });

  it("fades the far glow and the plume as the close-up fittings rise, since each bell then glows itself", () => {
    const parts = ShipModel.build("a", 1);
    const motion = { thrust: 1, phase: 0, fresh: false };
    ShipPose.apply(parts, ship(), motion, 1 / 60, 0, true, palette);
    const [glow, plume] = [
      parts.glow.material.opacity,
      parts.plume.material.opacity,
    ];
    expect(parts.thrust).toBe(motion.thrust);
    parts.close = 1;
    ShipPose.apply(parts, ship(), motion, 1 / 60, 0, true, palette);
    expect(parts.glow.material.opacity).toBeCloseTo(glow * 0.15, 6);
    expect(parts.plume.material.opacity).toBe(0);
    expect(plume).toBeGreaterThan(0.5);
  });
});
