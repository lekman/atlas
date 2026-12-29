import type { AgentStatus } from "@atlas/core";
import type { ShipDraw } from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import { Quaternion, Vector3 } from "three";

import { Colours } from "./colours";
import { PLUME_OPACITY, type ShipParts } from "./ship-model";

/** Statuses that need the reader, and so light the beacon and pulse the ring. */
const NEEDS: readonly AgentStatus[] = ["waiting", "blocked", "error"];

/**
 * The needs-you ring's width in model units as its pulse starts, and how
 * much it grows. It starts about as wide as the ship is long and grows to a
 * little over twice that, so the ring reads wherever the ship does.
 */
const RING = [3.2, 4.2] as const;

/** How much of the engine glow goes once a ship's close-up fittings stand; the plume goes whole. */
const CLOSE_GLOW = 0.85;

/** The way a ship's nose points before it turns. */
export const FORWARD = new Vector3(0, 0, 1);

/** A ship's smoothed state between frames: its engine and its place in the ring's pulse. */
export interface ShipMotion {
  thrust: number;
  phase: number;
  fresh: boolean;
}

/**
 * Poses one ship for a frame: turns it smoothly towards its heading, lets
 * its plume and engine glow follow its thrust, colours its band, and lights
 * its beacon and pulses its ring while it needs the reader. Under reduced
 * motion it turns at once, nothing flickers and the ring holds still.
 */
export class ShipPose {
  /** Applies the frame `ship` to `parts`, `dt` seconds after the last frame. */
  static apply(
    parts: ShipParts,
    ship: ShipDraw,
    motion: ShipMotion,
    dt: number,
    time: number,
    still: boolean,
    palette: StatusPalette | null,
  ): void {
    const { group } = parts;
    group.position.set(...ship.position);
    const want = new Quaternion().setFromUnitVectors(
      FORWARD,
      new Vector3(...ship.heading),
    );
    if (motion.fresh || still) group.quaternion.copy(want);
    else group.quaternion.slerp(want, 1 - Math.exp(-0.9 * dt));
    motion.fresh = false;
    motion.thrust = still
      ? ship.thrust
      : motion.thrust +
        (ship.thrust - motion.thrust) * (1 - Math.exp(-1.2 * dt));
    const flicker = still ? 1 : 0.92 + 0.08 * Math.sin(time * 9 + motion.phase);
    parts.plume.scale.set(1, 0.01 + motion.thrust * 4.2 * flicker, 1);
    parts.plume.visible = motion.thrust > 0.02;
    parts.thrust = motion.thrust;
    parts.glow.scale.setScalar(0.9 + motion.thrust * 1.6);
    const colour = Colours.parse(palette?.[ship.status] ?? "");
    parts.band = colour;
    const needs = NEEDS.includes(ship.status);
    parts.beacon.material.color.setHex(colour);
    parts.beacon.material.opacity = needs
      ? still
        ? 0.9
        : 0.5 + 0.45 * Math.sin(time * 2.6)
      : 0;
    const pulse = still ? 0.35 : (time * 0.55 + motion.phase) % 1;
    parts.ring.material.color.setHex(colour);
    parts.ring.material.opacity = needs ? (1 - pulse) * 0.9 : 0;
    parts.ring.scale.setScalar(RING[0] + pulse * RING[1]);
  }

  /**
   * Fades a ship's plume and engine glow as its close-up fittings rise, from
   * this frame's `close`. Close up each bell glows by itself, so the one glow
   * that stands for them from afar fades. `ShipHulls` calls it once it knows
   * `close`.
   */
  static fade(parts: ShipParts): void {
    parts.plume.material.opacity = PLUME_OPACITY * (1 - parts.close);
    parts.glow.material.opacity =
      (0.15 + parts.thrust * 0.85) * (1 - CLOSE_GLOW * parts.close);
  }
}
