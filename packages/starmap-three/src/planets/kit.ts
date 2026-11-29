import type { PlanetColours } from "@atlas/starmap";

import { Noise, type NoiseField, type Rgb } from "./noise";

/** One pixel of a surface: its colour, and how much it glows at night, 0 to 1. */
export interface Texel {
  c: Rgb;
  e?: number;
}

/** How a sphere design paints a point on its unit sphere. */
export type Surface = (N: NoiseField, x: number, y: number, z: number) => Texel;

/** The helpers every surface shares: cloud cover and polar caps. */
export class SurfaceKit {
  /** The helpers for a set of surface colours. */
  static of(surface: PlanetColours["surface"]) {
    const rgb = Noise.rgb;
    const mix = Noise.mix;
    const clouds = (
      N: NoiseField,
      p: [number, number, number],
      c: Rgb,
      amount: number,
      scale = 3.1,
    ): Rgb => {
      const k = N(p[0] * scale + 11, p[1] * scale * 1.6, p[2] * scale, 4);
      return k > 0.56
        ? mix(c, rgb(surface.cloud), Math.min(1, (k - 0.56) * 6) * amount)
        : c;
    };
    const caps = (
      N: NoiseField,
      [x, y, z]: [number, number, number],
      c: Rgb,
      limit: number,
    ): Rgb =>
      Math.abs(y) > limit + 0.07 * (N(x * 4, y * 4, z * 4, 3) - 0.5)
        ? rgb(surface.cap)
        : c;
    return { rgb, mix, clouds, caps };
  }
}
