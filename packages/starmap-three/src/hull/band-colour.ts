import { ColourMath, type Triple } from "../backdrop/colour-math";

/**
 * The status band, measured in hull radii from the hull's middle toward its
 * nose: where it starts and ends and how soft its edges are. `glow` is how
 * much of its status colour it gives off by itself, and `lit` how much of
 * the colour it reflects of the light falling on it.
 *
 * ACES tone mapping turns a colour's hue with its brightness: amber
 * (#ffb340, 36°) shows at 27° in deep shadow and 44° in full sun, and the
 * first port of the band, lit like plain paint, measured 20° on screen,
 * which reads as orange. So the band mostly glows at a level where ACES
 * keeps the hue (about 0.3 of full scale) and takes only a little from the
 * light, which keeps every status hue within a few degrees of itself from
 * shadow to sun, and far under the bloom threshold, so the ring and beacon
 * keep the glow.
 */
export const BAND = {
  start: 0.02,
  end: 0.26,
  soft: 0.025,
  glow: 0.26,
  lit: 0.12,
} as const;

/** The exposure `WebGlPipeline` gives ACES. */
const EXPOSURE = 1.05;

/**
 * The band's colour as glow plus a share of the light, run through ACES on
 * the CPU, so a spec can hold each status colour to its hue across the
 * light a hull meets. It models a fully painted band under white light.
 * The shader also blends the band's soft edges into the plating and lights
 * it from the sky, which is pulled toward grey but keeps a quarter of its
 * colour; those pixels are measured on screenshots, not here.
 */
export class BandColour {
  /** The band's light in the scene, linear, for a CSS colour under `light` (0 in shadow, about 1.5 in full sun). */
  static radiance(css: string, light: number): Triple {
    const k = BAND.glow + BAND.lit * light;
    return ColourMath.fromHex(css).map((c) => c * k) as never as Triple;
  }

  /** The band's hue on screen, in degrees, after the tone mapping. */
  static hue(css: string, light: number): number {
    return ColourMath.hsv(
      ColourMath.aces(BandColour.radiance(css, light), EXPOSURE),
    ).hue;
  }
}
