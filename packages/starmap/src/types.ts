import type { PlanetColours } from "./looks";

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

/** The nine planet designs, each drawn procedurally by the renderer. */
export const DESIGNS = [
  "desert",
  "dust",
  "jungle",
  "settled",
  "ice",
  "ocean",
  "gas-giant",
  "ring-habitat",
  "belt-station",
] as const;

/** One planet design. */
export type Design = (typeof DESIGNS)[number];

/** A star and everything around it: one Atlas client. */
export interface SystemPlace {
  id: string;
  name: string;
  position: Vector;
  /** The operator's own company, not a client: the home client, or one the deployment names. */
  company: boolean;
  /** Which kind of star it is, as an index into the galaxy's star colours. */
  star: number;
}

/** A planet: one workstream, on its orbit around its client's star. */
export interface PlanetPlace {
  id: string;
  systemId: string;
  name: string;
  design: Design;
  /** A number from the planet's name that seeds its painted surface. */
  seed: number;
  /** The planet's keep-out radius; sphere designs draw at 0.85 of it. */
  radius: number;
  /** Distance from the star. */
  orbit: number;
  /** Angle on the orbit at time zero, in radians. */
  phase: number;
  /** Radians per second at pace 1. */
  speed: number;
}

/** A task: an item, at its planet's cluster or, with no workstream, in its system's belt. */
export interface TaskPlace {
  id: string;
  /** The item's title. */
  name: string;
  systemId: string;
  /** The planet it circles, or null for the belt. */
  planetId: string | null;
  /** Distance from its planet's centre, or from the star in the belt. */
  orbit: number;
  angle: number;
  /** Height above the orbital plane. */
  height: number;
  /** Rock radius at no progress. */
  size: number;
}

/** Everything the layout places, as plain data, and the colours to paint it with. */
export interface Galaxy {
  systems: SystemPlace[];
  planets: PlanetPlace[];
  tasks: TaskPlace[];
  colours: PlanetColours;
  /** Where every system's belt starts and ends, from its star. */
  belt: readonly [number, number];
  /** Every star's radius. */
  starRadius: number;
}

/** The distance between neighbouring systems. */
export const SYSTEM_SPACING = 2470;

/** Where the belt starts and ends, from the star. */
export const BELT: readonly [number, number] = [330, 385];

/** The nearest and farthest planet orbits. */
export const PLANET_ORBITS: readonly [number, number] = [150, 255];

/** The smallest and largest planet keep-out radius. */
export const PLANET_RADIUS: readonly [number, number] = [9, 11.5];

/** A star's radius, four times the middle planet radius of 10.25. */
export const STAR_RADIUS = 41;
