/** A point or a direction in world units: x, y (up, out of the orbital plane) and z. */
export type Vector = readonly [number, number, number];

/** The three scales of travel: inside a planet's cluster, between planets, between systems. */
export type Tier = "local" | "planet" | "star";

/** How hard a ship burns on each tier, in world units per second squared, at pace 1. */
export const ACCELERATION: Readonly<Record<Tier, number>> = {
  local: 0.2,
  planet: 0.3,
  star: 0.75,
};

/** A hop shorter than this stays inside a planet's cluster. */
export const LOCAL_LIMIT = 80;

/** A burn longer than this crosses between systems. */
export const STAR_LIMIT = 1200;

/** No trip, however short, takes less than this many seconds. */
export const SHORTEST_TRIP = 10;

/** A path that passes closer than this to a star is lifted clear of it. */
export const STAR_CLEARANCE = 80;

/** One trip: where it starts and ends, its tier, how long it takes and how high it arcs. */
export interface Trip {
  from: Vector;
  to: Vector;
  tier: Tier;
  /** Seconds at pace 1. */
  duration: number;
  /** How far the middle of the path rises above the straight line. */
  arc: number;
}
