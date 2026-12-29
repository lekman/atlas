/**
 * When a hull's close-up fittings draw. Below `from` pixels of hull on
 * screen there are none. From there they rise out of the hull: the larger
 * fittings over the first half of the way to `full` pixels, the small ones
 * over the second half, since a pipe or a lamp under a pixel wide would
 * only shimmer. `from` sits inside the closest hull level (160 pixels and
 * up), so fittings only ever stand on a hull with every part.
 */
export const CLOSE = { from: 170, full: 430 } as const;

/** Says how far a hull's fittings have risen, from its length on screen. */
export class HullClose {
  /** From 0, hidden in the hull, to 1, every fitting standing, for a hull `pixels` long on screen. */
  static grow(pixels: number): number {
    if (!(pixels > CLOSE.from)) return 0;
    return Math.min(1, (pixels - CLOSE.from) / (CLOSE.full - CLOSE.from));
  }
}
