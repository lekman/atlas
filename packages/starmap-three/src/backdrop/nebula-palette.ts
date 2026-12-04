import { ColourMath, type Triple } from "./colour-math";

/**
 * The nebula's colour strata, as the screen would show them at full
 * strength. Every hue, as designed and as it reaches the screen through
 * the tone curve, sits at least 15 degrees from the status hues (green
 * 145, blue 200, amber 36, red 353) and from the violet of outside events
 * (261), and every one is tinted, never the idle grey.
 */
const STRATA = {
  /** The cool gas mass and its shock fronts: deep teal, hue 171. */
  teal: "#2f6b62",
  /** The warm gas mass, its floor, its shock fronts and the fine filaments: dust brown, hue 18. */
  brown: "#6b4a3c",
  /** The cool floor, the dust lanes and the galactic band: deep indigo, hue 235. */
  indigo: "#3a3f78",
} as const;

/** The name of one stratum. */
export type Stratum = keyof typeof STRATA;

/**
 * How the runtime sky shapes the baked radiance: a power curve about
 * `pivot` that digs the voids out, a `gain`, a `ceiling` in scene
 * light, and a `saturation` that pulls colours toward grey. The ceiling keeps the sky far under the bloom threshold (0.62)
 * and dark enough that every status ring keeps 3:1 contrast against it.
 */
const TONE = {
  pivot: 0.085,
  contrast: 2.15,
  gain: 0.05,
  ceiling: 0.05,
  saturation: 0.6,
};

/** The pipeline's tone-mapping exposure, which `WebGlPipeline` sets. */
const EXPOSURE = 1.05;

/**
 * The backdrop's colours, and the guard that keeps them apart from the
 * colours that mean something on the Star Map.
 */
export class NebulaPalette {
  /** Every stratum as a CSS colour. */
  static readonly STRATA = STRATA;

  /** The runtime sky's tone shaping. */
  static readonly TONE = TONE;

  /** A stratum as linear red, green and blue. */
  static linear(stratum: Stratum): Triple {
    return ColourMath.fromHex(STRATA[stratum]);
  }

  /** A stratum's hue at luminance 1, for a shader uniform: the shader sets the brightness. */
  static unit(stratum: Stratum): Triple {
    const colour = NebulaPalette.linear(stratum);
    const luma = ColourMath.luminance(colour);
    return colour.map((c) => c / luma) as never;
  }

  /**
   * The status colours a stratum could be mistaken for, as designed or as
   * the screen shows its brightest sky: within `degrees` of its hue while
   * saturated enough to show a hue, or grey when it is not. Pass only
   * the colours that carry a hue: the idle grey is caught by saturation.
   */
  static clashes(
    stratum: Stratum,
    against: readonly string[],
    degrees = 15,
  ): string[] {
    const looks = [
      NebulaPalette.linear(stratum),
      NebulaPalette.brightestSky(stratum),
    ].map((c) => ColourMath.hsv(c));
    if (looks.some((own) => own.saturation < 0.25)) return ["grey"];
    return against.filter((css) =>
      looks.some(
        (own) =>
          ColourMath.hueDistance(
            own.hue,
            ColourMath.hsv(ColourMath.fromHex(css)).hue,
          ) < degrees,
      ),
    );
  }

  /** The brightest sky the runtime shader can draw, in each stratum's colour, as it reaches the screen. */
  static brightestSky(stratum: Stratum): Triple {
    const colour = NebulaPalette.linear(stratum);
    const luma = ColourMath.luminance(colour);
    const scale = TONE.ceiling / luma;
    const pulled = colour.map(
      (c) => (luma + (c - luma) * TONE.saturation) * scale,
    ) as never as Triple;
    return ColourMath.aces(pulled, EXPOSURE);
  }

  /** The lowest contrast a status colour keeps against the brightest sky of any stratum. */
  static worstContrast(status: string): number {
    const ring = ColourMath.fromHex(status);
    return Math.min(
      ...(Object.keys(STRATA) as Stratum[]).map((s) =>
        ColourMath.contrast(ring, NebulaPalette.brightestSky(s)),
      ),
    );
  }
}
