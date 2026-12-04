/** A colour as red, green and blue, each from 0 to 1. */
export type Triple = readonly [number, number, number];

const INPUT: readonly Triple[] = [
  [0.59719, 0.35458, 0.04823],
  [0.076, 0.90834, 0.01566],
  [0.0284, 0.13383, 0.83777],
];
const OUTPUT: readonly Triple[] = [
  [1.60475, -0.53108, -0.07367],
  [-0.10208, 1.10813, -0.00605],
  [-0.00327, -0.07276, 1.07602],
];

const times = (m: readonly Triple[], c: Triple): Triple =>
  m.map((row) => row[0] * c[0] + row[1] * c[1] + row[2] * c[2]) as never;

/**
 * The colour sums the backdrop's checks need: sRGB to linear and back, hue,
 * relative luminance, WCAG contrast, and three.js's ACES tone curve, so a
 * test can say what a sky colour looks like once it reaches the screen.
 */
export class ColourMath {
  /** One sRGB channel, 0 to 1, as linear light. */
  static linear(channel: number): number {
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  }

  /** One linear channel as sRGB, 0 to 1. */
  static srgb(channel: number): number {
    const c = Math.min(1, Math.max(0, channel));
    return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  }

  /** A CSS colour such as "#2f6b64" as linear red, green and blue. */
  static fromHex(css: string): Triple {
    const n = Number.parseInt(css.replace("#", ""), 16);
    return [n >> 16, (n >> 8) & 255, n & 255].map((c) =>
      ColourMath.linear(c / 255),
    ) as never;
  }

  /** Hue in degrees, and saturation and value from 0 to 1, of a linear colour as the screen shows it. */
  static hsv(colour: Triple): {
    hue: number;
    saturation: number;
    value: number;
  } {
    const [r, g, b] = colour.map((c) => ColourMath.srgb(c)) as never as Triple;
    const max = Math.max(r, g, b);
    const span = max - Math.min(r, g, b);
    let hue = 0;
    if (span > 0 && max === r) hue = 60 * (((g - b) / span) % 6);
    else if (span > 0 && max === g) hue = 60 * ((b - r) / span + 2);
    else if (span > 0) hue = 60 * ((r - g) / span + 4);
    return {
      hue: (hue + 360) % 360,
      saturation: max > 0 ? span / max : 0,
      value: max,
    };
  }

  /** The shorter way round the colour wheel between two hues, in degrees. */
  static hueDistance(a: number, b: number): number {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  /** WCAG relative luminance of a linear colour. */
  static luminance(colour: Triple): number {
    return 0.2126 * colour[0] + 0.7152 * colour[1] + 0.0722 * colour[2];
  }

  /** WCAG contrast ratio between two linear colours, from 1 to 21. */
  static contrast(a: Triple, b: Triple): number {
    const [hi, lo] = [ColourMath.luminance(a), ColourMath.luminance(b)].sort(
      (x, y) => y - x,
    ) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  }

  /** A scene colour through three.js's ACES filmic curve at `exposure`, as the linear colour on screen. */
  static aces(colour: Triple, exposure: number): Triple {
    const scaled = colour.map((c) => (c * exposure) / 0.6) as never as Triple;
    const fitted = times(INPUT, scaled).map(
      (v) =>
        (v * (v + 0.0245786) - 0.000090537) /
        (v * (0.983729 * v + 0.432951) + 0.238081),
    ) as never as Triple;
    return times(OUTPUT, fitted).map((c) =>
      Math.min(1, Math.max(0, c)),
    ) as never;
  }
}
