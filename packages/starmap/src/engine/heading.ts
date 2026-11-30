import type { Fleet, Ship } from "../fleet";
import type { Vector } from "../types";
import { Vectors } from "../vectors";

/** Which way a ship faces, as a unit vector, and how hard its engine burns, 0 to 1. */
export interface Bearing {
  heading: Vector;
  thrust: number;
}

/** Seconds back the motion is measured over, to find which way a ship moves. */
const LOOK_BACK = 0.2;

const unit = (v: Vector): Vector | null => {
  const length = Vectors.length(v);
  return length > 1e-6 ? Vectors.scale(v, 1 / length) : null;
};

/**
 * Which way each ship faces. In flight it points along its path and burns,
 * then flips at the midpoint and burns backwards to slow down, easing off
 * just before it arrives. At work it faces the rock its laser hits; in
 * orbit it faces the way it moves. Under reduced motion nothing burns.
 */
export class Heading {
  /** A ship's bearing at `now`; `laser` is the point it works on, if any. */
  static of(
    fleet: Fleet,
    ship: Ship,
    position: Vector,
    laser: Vector | null,
    now: number,
    reducedMotion: boolean,
  ): Bearing {
    if (laser)
      return {
        heading: unit(Vectors.subtract(laser, position)) ?? [1, 0, 0],
        thrust: 0,
      };
    if (reducedMotion) return { heading: [1, 0, 0], thrust: 0 };
    const before = fleet.position(ship.id, now - LOOK_BACK) ?? position;
    const moving = unit(Vectors.subtract(position, before)) ?? [1, 0, 0];
    if (!ship.trip) return { heading: moving, thrust: 0 };
    const progress =
      (now - ship.trip.startedAt) / Math.max(1e-6, ship.trip.plan.duration);
    return {
      heading: progress < 0.5 ? moving : Vectors.scale(moving, -1),
      thrust: progress > 0.97 ? 0.15 : 1,
    };
  }
}
