import type { Vector } from "../types";
import { Vectors } from "../vectors";

/** How far a group of stars spreads, which a shot of all of them must hold. */
export class StarSpread {
  /** The middle of all stars, how far apart the farthest two are, and how far the farthest is from the middle. */
  static of(stars: readonly Vector[]): {
    centre: Vector;
    width: number;
    reach: number;
  } {
    if (!stars.length) return { centre: [0, 0, 0], width: 0, reach: 0 };
    const sum = stars.reduce((a, b) => Vectors.add(a, b), [0, 0, 0] as Vector);
    const centre = Vectors.scale(sum, 1 / stars.length);
    const width = Math.max(
      0,
      ...stars.flatMap((a) => stars.map((b) => Vectors.distance(a, b))),
    );
    const reach = Math.max(0, ...stars.map((s) => Vectors.distance(s, centre)));
    return { centre, width, reach };
  }
}
