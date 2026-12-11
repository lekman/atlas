/** What a shot shows. */
export type ShotKind =
  | "ship-working"
  | "ship-transit"
  | "ship-interstellar"
  | "ship-needs"
  | "beam"
  | "planet"
  | "system"
  | "galaxy";

/** One shot: its kind, its subject, and every system it shows. */
export interface Shot {
  kind: ShotKind;
  /** The ship, beam, planet or system it frames; empty for the whole galaxy. */
  subject: string;
  /** The systems in view; a shot that crosses systems names each one. */
  systems: string[];
}

/** What the director may fall back on when nothing is queued: subjects by kind, with their system. */
export interface Cast {
  /** `working` ships are shown before the others. */
  ships: Array<{ id: string; systemId: string; working?: boolean }>;
  planets: Array<{ id: string; systemId: string }>;
  systems: string[];
}

/** How long each kind of shot holds, in seconds at pace 1, and how much it matters. */
export const SHOTS: Readonly<
  Record<ShotKind, { hold: readonly [number, number]; priority: number }>
> = {
  "ship-working": { hold: [14, 26], priority: 1 },
  "ship-transit": { hold: [16, 30], priority: 2 },
  "ship-interstellar": { hold: [26, 45], priority: 3 },
  "ship-needs": { hold: [12, 20], priority: 3 },
  beam: { hold: [6, 8], priority: 2 },
  planet: { hold: [12, 20], priority: 0 },
  system: { hold: [12, 20], priority: 0 },
  galaxy: { hold: [10, 16], priority: 0 },
};

/** A higher-priority shot cuts in after this many seconds of the current one. */
export const CUT_IN = 8;

/** A queued shot not shown within this many seconds is dropped. */
export const SHOT_EXPIRY = 25;

/** The order the director walks when nothing is queued. */
export const LADDER: readonly ("ship" | "planet" | "system" | "galaxy")[] = [
  "ship",
  "planet",
  "ship",
  "system",
  "ship",
  "planet",
  "galaxy",
];

/**
 * The ship shot's orbit: radians per second, and its distance from what it
 * looks at, for a ship working a rock, a ship on its own, and a ship in
 * transit. A ship is about one unit long and a rock three to four across, so
 * the working shot stands back far enough to hold both.
 */
export const SHIP_ORBIT = {
  speed: 0.035,
  working: 9.5,
  alone: 5,
  transit: 7,
} as const;
