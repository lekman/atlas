// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Plate } from "./plating";

/** Where a texel sits on its plate: its distance to each edge, in tile units. */
export interface OnPlate {
  /** Distance to the left, right, bottom and top edge. */
  to: readonly [number, number, number, number];
  /** One texel, in tile units. */
  texel: number;
}

/** The half-width of a seam by the level of the cut that made it, in tile units: the tile border widest. */
const SEAM = [0.0065, 0.0045, 0.0034, 0.0027, 0.0022] as const;

/** How far bolts sit in from a plate's edge, and their spacing along it, in tile units. */
const BOLTS = { inset: 0.02, pitch: 0.03, radius: 0.0045 } as const;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The plate-scale features Starfall's hull bake draws (MIT, e01.ai), as
 * plain functions of where a texel sits on its plate: seams whose width
 * follows the level of the cut and never drops under 1.4 texels, so they
 * survive mipmapping, and rows of bolts inset from the edges, spaced so a
 * whole number of bolts fits each edge.
 */
export class PlateFeatures {
  /** The seam mask: 1 in the gap between plates, 0 on the plate. */
  static seam(plate: Plate, at: OnPlate): number {
    let mask = 0;
    for (let i = 0; i < 4; i++) {
      const level = Math.min(plate.edges[i]!, SEAM.length - 1);
      const width = Math.max(SEAM[level]!, at.texel * 1.4);
      mask = Math.max(mask, 1 - smooth(width, width + at.texel, at.to[i]!));
    }
    return mask;
  }

  /** The bolt mask: 1 on a bolt head, 0 between them. */
  static bolts(plate: Plate, at: OnPlate): number {
    const [left, right, bottom, top] = at.to;
    const wide = plate.x1 - plate.x0;
    const tall = plate.y1 - plate.y0;
    let mask = 0;
    // Rows along the left and right edges run up the plate; the others across it.
    const rows: Array<[number, number, number]> = [
      [left, bottom, tall],
      [right, bottom, tall],
      [bottom, left, wide],
      [top, left, wide],
    ];
    for (const [off, along, length] of rows) {
      const inside = along > BOLTS.inset && along < length - BOLTS.inset;
      if (!inside) continue;
      const count = Math.max(1, Math.round(length / BOLTS.pitch));
      const step = length / count;
      const nearest = (Math.floor(along / step) + 0.5) * step;
      const d = Math.hypot(off - BOLTS.inset, along - nearest);
      mask = Math.max(
        mask,
        1 - smooth(BOLTS.radius, BOLTS.radius + at.texel, d),
      );
    }
    return mask;
  }

  /** The distance from a texel to its plate's nearest edge, in tile units. */
  static edge(at: OnPlate): number {
    return Math.min(...at.to);
  }

  /** A smoothstep, as GLSL's. */
  static smooth(a: number, b: number, x: number): number {
    return smooth(a, b, x);
  }
}
