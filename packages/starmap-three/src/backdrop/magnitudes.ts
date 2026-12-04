import type { Seeded } from "../random";

/** How one star shines: its point size in pixels, its brightness in scene light, and its temperature from 0 to 1. */
export interface StarLight {
  size: number;
  gain: number;
  temperature: number;
}

/** The bloom pass's threshold in scene light, which `WebGlPipeline` sets. */
const BLOOM = 0.62;

/**
 * The spread of star brightness. Adapted from Starfall (MIT, e01.ai): a
 * steep power law, so most stars are faint and only a handful are bright,
 * which is what makes a field read as stars and not as confetti. Hotter
 * stars are brighter, as luminous stars really are.
 *
 * Atlas keeps every ordinary star under the bloom threshold. Only the
 * first `BRIGHT` stars of the catalogue cross it, so a few of them glow.
 */
export class Magnitudes {
  /** How many stars at the start of the catalogue are the bright few. */
  static readonly BRIGHT = 28;

  /** The bloom threshold ordinary stars stay under. */
  static readonly BLOOM = BLOOM;

  /** The power that shapes the spread: higher means fewer bright stars. */
  static readonly STEEPNESS = 3.6;

  /** A star's light from two random draws: `bright` for one of the bright few. */
  static light(random: Seeded, bright: boolean): StarLight {
    const m = bright
      ? 0.78 + 0.22 * random.next()
      : random.next() ** Magnitudes.STEEPNESS;
    const temperature = Math.min(
      1,
      Math.max(0.04, 0.46 + random.gauss() * 0.2 + m * 0.34),
    );
    return bright
      ? { size: 2.4 + m * 1.8, gain: 0.7 + m * 0.9, temperature }
      : { size: 1.1 + m * 1.7, gain: 0.06 + m * 0.5, temperature };
  }
}
