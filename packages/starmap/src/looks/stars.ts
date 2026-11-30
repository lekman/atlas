/** A kind of star: the bright and dark ends of its churning surface, and its glow. */
export interface StarLook {
  hot: number;
  cool: number;
  glow: number;
}

/**
 * The kinds of star, one picked for each system by its id. The dark ends
 * stay below the brightness that reads as a status, and the glows stay pale.
 */
export const STARS: readonly StarLook[] = [
  { hot: 0xfff0c2, cool: 0x8a4a1f, glow: 0xffd9a8 },
  { hot: 0xf2f8ff, cool: 0x2a4f8a, glow: 0xb8d4ff },
  { hot: 0xffffff, cool: 0x6a6f80, glow: 0xe8eeff },
  { hot: 0xffd8c0, cool: 0x8a2a1f, glow: 0xffc8b0 },
  { hot: 0xe8fff8, cool: 0x1f6a6a, glow: 0xbfeee6 },
];

/**
 * The legend's marks: a message (the tight beam), an event from an outside
 * system, and a ship in transit. Working and waiting use the status hues.
 * The beam keeps the first sketch's cyan, close to the watching blue; it is
 * an event, not decoration, so the decoration check leaves it out.
 */
export const MARKS = {
  message: 0x66e0ff,
  outside: 0xb48cff,
  transit: 0xc8d2e0,
} as const;
