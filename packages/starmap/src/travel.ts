import {
  ACCELERATION,
  LOCAL_LIMIT,
  SHORTEST_TRIP,
  STAR_CLEARANCE,
  STAR_LIMIT,
  STAR_RADIUS,
  type Tier,
  type Trip,
  type Vector,
} from "./types";
import { Vectors } from "./vectors";

/** How far above a star's surface a path must stay, and how finely a path is sampled to check it. */
const SURFACE = { gap: 10, samples: 200 } as const;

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

  /**
   * The trip from one point to another, past the given stars. The arc comes
   * from the star the straight line passes closest to; if the path would
   * still come within 10 units of any star's surface, as a trip leaving a
   * star for another system can, the arc rises until it does not.
   */
  static plan(from: Vector, to: Vector, stars: readonly Vector[]): Trip {
    const distance = Vectors.distance(from, to);
    const tier = Travel.tier(distance);
    const miss = (s: Vector) => Vectors.closestApproach(from, to, s);
    const star = stars.reduce<Vector | null>(
      (best, s) => (best && miss(best) <= miss(s) ? best : s),
      null,
    );
    const trip: Trip = {
      from,
      to,
      tier,
      duration: Travel.duration(distance, tier),
      arc: Travel.arc(from, to, star),
    };
    for (let tries = 0; tries < 40 && Travel.grazes(trip, stars); tries++)
      trip.arc = trip.arc * 1.15 + 5;
    return trip;
  }

  /** Whether the path comes within the gap of any star's surface. */
  static grazes(trip: Trip, stars: readonly Vector[]): boolean {
    for (let i = 0; i <= SURFACE.samples; i++) {
      const at = Travel.position(trip, (trip.duration * i) / SURFACE.samples);
      for (const s of stars)
        if (Vectors.distance(at, s) < STAR_RADIUS + SURFACE.gap) return true;
    }
    return false;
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
