// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/** A hull's detail level: 0 has every part, 1 the larger parts, 2 the silhouette. */
export type HullLevel = 0 | 1 | 2;

/**
 * What each level keeps and when it draws. A level leaves out every part
 * shorter than `drop` of the hull's length, gives a tube at most `sides`
 * sides, and draws from `from` pixels of hull on screen. A hull under 48
 * pixels shows its outline and band; small fittings would draw as noise.
 */
export const HULL_LEVELS = [
  { drop: 0, sides: 24, from: 160 },
  { drop: 0.08, sides: 8, from: 48 },
  { drop: 0.12, sides: 6, from: 0 },
] as const satisfies readonly {
  drop: number;
  sides: number;
  from: number;
}[];

/** How far past a threshold a hull must go before it changes level, so a hull at the edge does not flick between two. */
const MARGIN = 0.15;

/**
 * Picks a hull's detail level by its length on screen, as Starfall's fleet
 * renderer picks a level of detail by a ship's projected size (MIT, e01.ai).
 */
export class HullDetail {
  /** The length in pixels of a hull `length` units long, `distance` away, under a camera of `fov` degrees on a view `height` pixels tall. */
  static pixels(
    length: number,
    distance: number,
    fov: number,
    height: number,
  ): number {
    const span = 2 * Math.max(distance, 1e-6) * Math.tan((fov * Math.PI) / 360);
    return (length / span) * height;
  }

  /**
   * The level for a hull `pixels` long on screen, given the level it drew
   * at last. From the last level it steps one level at a time, and only
   * across a threshold it has passed by the margin, so a jump across two
   * thresholds holds each one's margin.
   */
  static level(pixels: number, previous?: HullLevel): HullLevel {
    if (previous === undefined)
      return HULL_LEVELS.findIndex((l) => pixels >= l.from) as HullLevel;
    let level: number = previous;
    while (level > 0 && pixels >= HULL_LEVELS[level - 1]!.from * (1 + MARGIN))
      level--;
    while (
      level < HULL_LEVELS.length - 1 &&
      pixels < HULL_LEVELS[level]!.from * (1 - MARGIN)
    )
      level++;
    return level as HullLevel;
  }
}
