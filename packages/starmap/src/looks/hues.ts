/** The status hue families every world keeps: running, watching, waiting, blocked. Idle is grey. */
export const STATUS_HUES = {
  running: 146,
  watching: 201,
  waiting: 36,
  blocked: 353,
} as const;

/** How close in hue, and how strong, a colour must be to read as a status. */
export const STATUS_LIKE = { hue: 25, saturation: 0.45, value: 0.55 } as const;

/**
 * Colour checks for decoration. A planet, a halo or a light may be any
 * colour except one that reads as a status: strong, bright, and within
 * 25 degrees of a status hue.
 */
export class Hues {
  /** Hue in degrees, saturation and value from 0 to 1, of a 0xrrggbb colour. */
  static hsv(colour: number): {
    hue: number;
    saturation: number;
    value: number;
  } {
    const r = ((colour >> 16) & 255) / 255;
    const g = ((colour >> 8) & 255) / 255;
    const b = (colour & 255) / 255;
    const max = Math.max(r, g, b);
    const range = max - Math.min(r, g, b);
    let hue = 0;
    if (range > 0) {
      if (max === r) hue = 60 * (((g - b) / range + 6) % 6);
      else if (max === g) hue = 60 * ((b - r) / range + 2);
      else hue = 60 * ((r - g) / range + 4);
    }
    return { hue, saturation: max ? range / max : 0, value: max };
  }

  /** The status a colour could be mistaken for, or null. */
  static statusLike(colour: number): keyof typeof STATUS_HUES | null {
    const { hue, saturation, value } = Hues.hsv(colour);
    if (saturation < STATUS_LIKE.saturation || value < STATUS_LIKE.value)
      return null;
    for (const [status, family] of Object.entries(STATUS_HUES) as Array<
      [keyof typeof STATUS_HUES, number]
    >) {
      const apart = Math.abs(((hue - family + 540) % 360) - 180);
      if (apart < STATUS_LIKE.hue) return status;
    }
    return null;
  }
}
