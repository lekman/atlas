import {
  ACCELERATION,
  LOCAL_LIMIT,
  SHORTEST_TRIP,
  STAR_CLEARANCE,
  STAR_LIMIT,
  type Tier,
  type Trip,
  type Vector,
} from "./types";
import { Vectors } from "./vectors";

/**
 * How a ship travels: it accelerates to the midpoint, flips and decelerates,
 * on a straight line lifted by an arc so it clears the bodies it leaves and
 * the star it passes. Durations are at pace 1; the view divides by pace.
 */
export class Travel {
  /** The tier a distance belongs to. */
  static tier(distance: number): Tier {
    if (distance > STAR_LIMIT) return "star";
    return distance > LOCAL_LIMIT ? "planet" : "local";
  }

  /** Seconds to cover a distance with flip and burn: max(10, 2 × √(d ÷ a)). */
  static duration(distance: number, tier = Travel.tier(distance)): number {
    return Math.max(
      SHORTEST_TRIP,
      2 * Math.sqrt(distance / ACCELERATION[tier]),
    );
  }

  /**
   * How high the path arcs: 0.28 of a local hop, else the smaller of 0.08 of
   * the distance and 30, and between planets at least 110 minus how close
   * the straight line passes to the star, when that is under 80.
   */
  static arc(from: Vector, to: Vector, star: Vector | null): number {
    const distance = Vectors.distance(from, to);
    const tier = Travel.tier(distance);
    if (tier === "local") return distance * 0.28;
    const arc = Math.min(distance * 0.08, 30);
    if (tier !== "planet" || !star) return arc;
    const miss = Vectors.closestApproach(from, to, star);
    return miss < STAR_CLEARANCE ? Math.max(arc, 110 - miss) : arc;
  }

  /** The trip from one point to another, past the given star. */
  static plan(from: Vector, to: Vector, star: Vector | null): Trip {
    const distance = Vectors.distance(from, to);
    const tier = Travel.tier(distance);
    return {
      from,
      to,
      tier,
      duration: Travel.duration(distance, tier),
      arc: Travel.arc(from, to, star),
    };
  }

  /** How far along the path a ship is, 0 to 1, after `elapsed` seconds: quadratic in, flip, quadratic out. */
  static progress(trip: Trip, elapsed: number): number {
    const u = Math.min(1, Math.max(0, elapsed / trip.duration));
    return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  }

  /** Where the ship is after `elapsed` seconds. */
  static position(trip: Trip, elapsed: number): Vector {
    const e = Travel.progress(trip, elapsed);
    const [x, y, z] = Vectors.lerp(trip.from, trip.to, e);
    return [x, y + Math.sin(Math.PI * e) * trip.arc, z];
  }

  /** Whether the ship has flipped and is decelerating. */
  static flipped(trip: Trip, elapsed: number): boolean {
    return elapsed / trip.duration >= 0.5;
  }
}
