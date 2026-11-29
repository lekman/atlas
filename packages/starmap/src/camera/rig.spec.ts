import { describe, expect, it } from "bun:test";

import { Vectors } from "../vectors";
import { CameraRig } from "./rig";
import type { Stage } from "./types";

const stage: Stage = {
  ship: (id) =>
    id === "a"
      ? { position: [0, 0, 0], transit: false, task: [10, 0, 0] }
      : id === "b"
        ? { position: [100, 0, 0], transit: true, task: null }
        : null,
  planet: (id) => (id === "p" ? { position: [200, 0, 0], radius: 10 } : null),
  system: (id) => (id === "s" ? [0, 0, 0] : id === "t" ? [2470, 0, 0] : null),
  systems: () => [
    [0, 0, 0],
    [2470, 0, 0],
  ],
};

describe("CameraRig", () => {
  it("circles a working ship close, looking between it and its task", () => {
    const pose = CameraRig.shot(
      { kind: "ship-working", subject: "a", systems: ["s"] },
      stage,
      0,
      0,
    )!;
    expect(pose.target).toEqual([4, 0, 0]);
    expect(Vectors.distance(pose.position, pose.target)).toBeCloseTo(
      Math.hypot(12, 12 * 0.36),
      6,
    );
    expect(pose.fov).toBe(50);
  });

  it("stands farther off a ship in transit", () => {
    const pose = CameraRig.shot(
      { kind: "ship-transit", subject: "b", systems: ["s"] },
      stage,
      0,
      0,
    )!;
    expect(Vectors.distance(pose.position, pose.target)).toBeCloseTo(
      Math.hypot(17, 17 * 0.36),
      6,
    );
  });

  it("looks across a beam from the side, at its middle", () => {
    const pose = CameraRig.shot(
      { kind: "beam", subject: "a>b", systems: ["s"] },
      stage,
      0,
      0,
    )!;
    expect(pose.target).toEqual([50, 0, 0]);
    expect(Math.abs(pose.position[2])).toBeGreaterThan(80);
  });

  it("frames a planet, a system and the galaxy wider, and returns null for a missing subject", () => {
    const planet = CameraRig.shot(
      { kind: "planet", subject: "p", systems: ["s"] },
      stage,
      0,
      0,
    )!;
    expect(Vectors.distance(planet.position, planet.target)).toBeGreaterThan(
      86,
    );
    expect(
      CameraRig.shot(
        { kind: "system", subject: "s", systems: ["s"] },
        stage,
        0,
        0,
      )?.target,
    ).toEqual([0, 0, 0]);
    expect(
      CameraRig.shot(
        { kind: "galaxy", subject: "", systems: ["s", "t"] },
        stage,
        0,
        0,
      )?.target,
    ).toEqual([1235, 0, 0]);
    expect(
      CameraRig.shot(
        { kind: "planet", subject: "gone", systems: ["s"] },
        stage,
        0,
        0,
      ),
    ).toBeNull();
  });

  it("spins the Chart view slowly at 30 to 50 degrees above the plane", () => {
    for (const t of [0, 30, 60, 120]) {
      const pose = CameraRig.chart(stage, "s", t, 0, 16 / 9);
      const offset = Vectors.subtract(pose.position, pose.target);
      const elevation =
        (Math.asin(offset[1] / Vectors.length(offset)) * 180) / Math.PI;
      expect(elevation).toBeGreaterThanOrEqual(30 - 1e-9);
      expect(elevation).toBeLessThanOrEqual(50 + 1e-9);
      expect(pose.fov).toBe(32);
    }
    const start = CameraRig.chart(stage, "s", 0, 0, 1);
    const later = CameraRig.chart(stage, "s", 60, 0, 1);
    const turned =
      Math.atan2(later.position[2], later.position[0]) -
      Math.atan2(start.position[2], start.position[0]);
    expect(turned).toBeCloseTo(0.015 * 60, 6);
  });

  it("blends between poses", () => {
    const a = {
      position: [0, 0, 0] as const,
      target: [0, 0, 0] as const,
      fov: 50,
    };
    const b = {
      position: [10, 0, 0] as const,
      target: [0, 10, 0] as const,
      fov: 32,
    };
    expect(CameraRig.between(a, b, 0.5)).toEqual({
      position: [5, 0, 0],
      target: [0, 5, 0],
      fov: 41,
    });
  });
});
