import { ColourMath, type Triple } from "./colour-math";

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Star colour by temperature. Adapted from Starfall (MIT, e01.ai): the CPU
 * mirror of its `sf_blackbody`, a rough Planckian curve where 0 is about
 * 1,000 K (red) and 1 about 12,000 K (blue-white).
 */
export class Blackbody {
  /** The raw curve at `t` from 0 to 1, in linear light. */
  static curve(t: number): Triple {
    const k = 1 + 11 * clamp(t);
    return [
      clamp(1.4 - 0.06 * k) + 0.25,
      clamp(0.35 + 0.1 * k - 0.004 * k * k),
      clamp(-0.35 + 0.2 * k),
    ];
  }

  /**
   * A star's colour at `t`, with luminance 1 so temperature moves the hue
   * and not the brightness. It is mixed `white` of the way toward white, so
   * a cool star reads as a warm white point and never as a status amber or
   * red.
   */
  static star(t: number, white = 0.45): Triple {
    const raw = Blackbody.curve(t);
    const luma = Math.max(ColourMath.luminance(raw), 0.08);
    return raw.map((c) => (c / luma) * (1 - white) + white) as never;
  }
}
