/** A whole-number hash of a lattice point and a seed, from 0 up to 1. */
const hash = (x: number, y: number, seed: number): number => {
  let h = Math.imul(x, 374_761_393) ^ Math.imul(y, 668_265_263);
  h = Math.imul(h ^ Math.imul(seed, 2_246_822_519), 3_266_489_917);
  h ^= h >>> 15;
  h = Math.imul(h, 2_654_435_761);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
};

/** Smoothstep between lattice points. */
const ease = (t: number) => t * t * (3 - 2 * t);

/** A whole number wrapped into 0 up to `period`. */
const wrap = (i: number, period: number) => ((i % period) + period) % period;

/**
 * Noise that tiles, for the hull's baked textures. Adapted from the tiling
 * noise in Starfall's hull bake (MIT, e01.ai): the lattice wraps at the
 * period, so a texture made from it repeats without a seam. Value noise
 * rather than Starfall's gradient noise, since it is evaluated on the CPU
 * once and only its look matters. Every function returns 0 to 1.
 */
export class TileNoise {
  /** A per-cell hash, from 0 up to 1, for picking one value per plate or block. */
  static hash(x: number, y: number, seed: number): number {
    return hash(Math.floor(x), Math.floor(y), seed);
  }

  /** Value noise at `x`, `y` in lattice units, repeating every `period` cells. */
  static value(x: number, y: number, period: number, seed: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const u = ease(x - ix);
    const v = ease(y - iy);
    const [x0, x1] = [wrap(ix, period), wrap(ix + 1, period)];
    const [y0, y1] = [wrap(iy, period), wrap(iy + 1, period)];
    const top = hash(x0, y0, seed) * (1 - u) + hash(x1, y0, seed) * u;
    const bottom = hash(x0, y1, seed) * (1 - u) + hash(x1, y1, seed) * u;
    return top * (1 - v) + bottom * v;
  }

  /** Layers of value noise at `x`, `y` from 0 to 1 across the tile, the first layer `period` cells across. */
  static fbm(
    x: number,
    y: number,
    period: number,
    octaves: number,
    seed: number,
  ): number {
    let sum = 0;
    let weight = 0;
    let amplitude = 0.5;
    let cells = period;
    for (let i = 0; i < octaves; i++) {
      sum += amplitude * TileNoise.value(x * cells, y * cells, cells, seed + i);
      weight += amplitude;
      amplitude *= 0.5;
      cells *= 2;
    }
    return sum / weight;
  }
}
