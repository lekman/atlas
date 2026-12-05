import { describe, expect, it } from "bun:test";

import type { Vector } from "../types";
import { Vectors } from "../vectors";
import { CameraOffset } from "./offset";
import { ADJUST, type Pose } from "./types";

const RADIANS = Math.PI / 180;
const NONE = { tilt: 0, orbit: 0, zoom: 1 };

/** A ship shot: five units out, about 20 degrees above the plane, looking at a point off the origin. */
const target: Vector = [100, 2, -40];
const base: Pose = {
  position: Vectors.add(target, [5, 1.8, 0]),
  target,
  fov: 50,
};

const elevation = (pose: Pose) => {
  const o = Vectors.subtract(pose.position, pose.target);
  return Math.atan2(o[1], Math.hypot(o[0], o[2]));
};
const distance = (pose: Pose) => Vectors.distance(pose.position, pose.target);

describe("CameraOffset", () => {
  it("leaves the shot alone until nudged", () => {
    const offset = new CameraOffset();
    offset.follow("ship-working:a");
    expect(offset.apply(base)).toBe(base);
  });

  it("keeps the target where it was, so it stays in the middle of the screen", () => {
    const offset = new CameraOffset();
    offset.follow("ship-working:a");
    offset.nudge({ tilt: 0.3, orbit: 1, zoom: 0.7 }, base);
    const moved = offset.apply(base);
    expect(moved.target).toEqual(base.target);
    expect(moved.fov).toBe(base.fov);
    expect(moved.position).not.toEqual(base.position);
  });

  it("tilts, orbits and zooms by what it was given", () => {
    const offset = new CameraOffset();
    offset.follow("ship-working:a");
    offset.nudge({ tilt: 0.2, orbit: 0.5, zoom: 0.8 }, base);
    const moved = offset.apply(base);
    expect(elevation(moved)).toBeCloseTo(elevation(base) + 0.2, 6);
    expect(distance(moved)).toBeCloseTo(distance(base) * 0.8, 6);
    const o = Vectors.subtract(moved.position, target);
    expect(Math.atan2(o[2], o[0])).toBeCloseTo(0.5, 6);
  });

  it("never tilts over the top or under the plane", () => {
    const offset = new CameraOffset();
    offset.follow("ship-working:a");
    offset.nudge({ ...NONE, tilt: 10 }, base);
    expect(elevation(offset.apply(base))).toBeCloseTo(ADJUST.high * RADIANS, 6);
    offset.nudge({ ...NONE, tilt: -10 }, base);
    expect(elevation(offset.apply(base))).toBeCloseTo(ADJUST.low * RADIANS, 6);
  });

  it("zooms no nearer than the floor, so the hull is not cut, and no farther than the far limit", () => {
    const offset = new CameraOffset();
    offset.follow("ship-working:a");
    offset.nudge({ ...NONE, zoom: 0.01 }, base);
    expect(distance(offset.apply(base))).toBeCloseTo(ADJUST.floor, 6);
    offset.nudge({ ...NONE, zoom: 1000 }, base);
    expect(distance(offset.apply(base))).toBeCloseTo(
      distance(base) * ADJUST.far,
      6,
    );
  });

  it("zooms a wide shot to the near factor, well outside the floor", () => {
    const wide: Pose = {
      ...base,
      position: Vectors.add(target, [600, 300, 0]),
    };
    const offset = new CameraOffset();
    offset.follow("system:halcyon");
    offset.nudge({ ...NONE, zoom: 0.01 }, wide);
    expect(distance(offset.apply(wide))).toBeCloseTo(
      distance(wide) * ADJUST.near,
      6,
    );
  });

  it("keeps the adjustment while it follows the same shot", () => {
    const offset = new CameraOffset();
    offset.follow("ship-working:a");
    offset.nudge({ tilt: 0.2, orbit: 0.4, zoom: 0.5 }, base);
    offset.follow("ship-working:a");
    const { tilt, orbit, zoom } = offset.state;
    expect(tilt).toBeCloseTo(0.2, 9);
    expect(orbit).toBeCloseTo(0.4, 9);
    expect(zoom).toBeCloseTo(0.5, 9);
  });

  it("clears the adjustment when it follows no shot, even twice", () => {
    const offset = new CameraOffset();
    offset.follow(null);
    offset.nudge({ tilt: 0.2, orbit: 0.4, zoom: 0.5 }, base);
    offset.follow(null);
    expect(offset.state).toEqual(NONE);
  });

  it("starts again from the shot's own framing on a new target", () => {
    const offset = new CameraOffset();
    offset.follow("ship-working:a");
    offset.nudge({ tilt: 0.2, orbit: 0.4, zoom: 0.5 }, base);
    offset.follow("ship-working:b");
    expect(offset.state).toEqual(NONE);
    expect(offset.apply(base)).toBe(base);
  });
});
