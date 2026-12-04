import type { Seeded } from "../random";

/**
 * One plate in a tile, in tile units from 0 to 1: its corners, the level
 * of the cut that made each edge (left, right, bottom, top; 0 is the tile's
 * own border, the widest seam), and a hash of its own from 0 up to 1.
 */
export interface Plate {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  edges: readonly [number, number, number, number];
  id: number;
}

/** How deep the cuts go, the smallest plate edge, and the grid cuts snap to, in tile units. */
export interface PlatingShape {
  depth: number;
  smallest: number;
  snap: number;
}

/**
 * Lays out a tile of hull plating by cutting it again and again. Adapted
 * from the plate layout in Starfall's hull bake (MIT, e01.ai): each cut
 * splits a plate across its longer side, so plates come out in a spread of
 * sizes, and a deeper cut leaves a finer seam. Cuts snap to a grid so the
 * seams land on whole texels. The plates cover the tile exactly once.
 */
export class Plating {
  /** The plates of one tile, cut by `random` to `shape`. */
  static layout(random: Seeded, shape: PlatingShape): Plate[] {
    const plates: Plate[] = [];
    const cut = (plate: Plate, level: number): void => {
      const wide = plate.x1 - plate.x0;
      const tall = plate.y1 - plate.y0;
      const across = wide >= tall;
      const span = across ? wide : tall;
      // Every plate is cut at the first level; deeper, fewer are.
      const go = level === 0 || random.next() < 0.9 - level * 0.09;
      if (level >= shape.depth || span < shape.smallest * 2 || !go) {
        plates.push(plate);
        return;
      }
      const start = across ? plate.x0 : plate.y0;
      const at = Plating.snap(
        start + span * random.between(0.3, 0.7),
        shape.snap,
      );
      const low = Math.max(start + shape.smallest, at);
      const split = Math.min(start + span - shape.smallest, low);
      const [l, r, b, t] = plate.edges;
      const next = level + 1;
      if (across) {
        cut({ ...plate, x1: split, edges: [l, next, b, t] }, next);
        cut({ ...plate, x0: split, edges: [next, r, b, t] }, next);
      } else {
        cut({ ...plate, y1: split, edges: [l, r, b, next] }, next);
        cut({ ...plate, y0: split, edges: [l, r, next, t] }, next);
      }
    };
    cut({ x0: 0, y0: 0, x1: 1, y1: 1, edges: [0, 0, 0, 0], id: 0 }, 0);
    return plates.map((plate) => ({ ...plate, id: random.next() }));
  }

  /** `value` on the nearest step of `grid`. */
  static snap(value: number, grid: number): number {
    return Math.round(value / grid) * grid;
  }
}
