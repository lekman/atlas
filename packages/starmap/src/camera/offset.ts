import type { Vector } from "../types";
import { Vectors } from "../vectors";
import { ADJUST, type CameraNudge, type Pose } from "./types";

const RADIANS = Math.PI / 180;
const FULL_TURN = Math.PI * 2;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** Where a camera sits around what it looks at: its distance, its angle above the plane, and its bearing on the plane. */
const around = (pose: Pose) => {
  const offset = Vectors.subtract(pose.position, pose.target);
  return {
    distance: Vectors.length(offset),
    elevation: Math.atan2(offset[1], Math.hypot(offset[0], offset[2])),
    azimuth: Math.atan2(offset[2], offset[0]),
  };
};

/** The angles above the plane allowed around a shot at `elevation`; a shot outside the limits may always stay where it is. */
const heights = (elevation: number): [number, number] => [
  Math.min(ADJUST.low * RADIANS, elevation),
  Math.max(ADJUST.high * RADIANS, elevation),
];

/** The distance factors allowed around a shot `distance` away. */
const reach = (distance: number): [number, number] => [
  Math.max(ADJUST.near, Math.min(1, ADJUST.floor / distance)),
  ADJUST.far,
];

/**
 * The reader's own adjustment to the 3D view: tilt, orbit and zoom around
 * what the current shot looks at, which stays in the middle of the screen.
 * It belongs to one shot. While the camera follows the same ship it is
 * kept; any other shot starts again from that shot's own framing.
 */
export class CameraOffset {
  private shot: string | null = null;
  private tilt = 0;
  private orbit = 0;
  private zoom = 1;

  /** The adjustment as it stands: radians of tilt and orbit, and the distance factor. */
  get state(): CameraNudge {
    return { tilt: this.tilt, orbit: this.orbit, zoom: this.zoom };
  }

  /** Keeps the adjustment for the shot named `shot`; a different shot, or none, clears it. */
  follow(shot: string | null): void {
    if (shot !== null && shot === this.shot) return;
    this.shot = shot;
    this.tilt = this.orbit = 0;
    this.zoom = 1;
  }

  /** Adds one nudge, held inside the limits around the shot's own pose `base`. */
  nudge(delta: CameraNudge, base: Pose): void {
    const { distance, elevation } = around(base);
    if (distance < 1e-9) return;
    const [low, high] = heights(elevation);
    this.tilt =
      clamp(elevation + this.tilt + delta.tilt, low, high) - elevation;
    this.orbit = (this.orbit + delta.orbit) % FULL_TURN;
    const [near, far] = reach(distance);
    this.zoom = clamp(this.zoom * delta.zoom, near, far);
  }

  /** The shot's own pose `base` with the adjustment applied: the same target, turned, tilted, nearer or farther. */
  apply(base: Pose): Pose {
    if (!this.tilt && !this.orbit && this.zoom === 1) return base;
    const { distance, elevation, azimuth } = around(base);
    if (distance < 1e-9) return base;
    const [low, high] = heights(elevation);
    const [near, far] = reach(distance);
    const height = clamp(elevation + this.tilt, low, high);
    const bearing = azimuth + this.orbit;
    const length = distance * clamp(this.zoom, near, far);
    const position: Vector = Vectors.add(base.target, [
      Math.cos(height) * Math.cos(bearing) * length,
      Math.sin(height) * length,
      Math.cos(height) * Math.sin(bearing) * length,
    ]);
    return { ...base, position };
  }
}
