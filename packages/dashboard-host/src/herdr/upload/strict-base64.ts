/** Only the base64 alphabet, then at most two padding characters. */
const SHAPE = /^[A-Za-z0-9+/]*={0,2}$/;

/** Each base64 character's value, by its character code; 255 for anything else. */
const VALUES: Uint8Array = (() => {
  const values = new Uint8Array(128).fill(255);
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  for (let i = 0; i < alphabet.length; i++) values[alphabet.charCodeAt(i)] = i;
  return values;
})();

/**
 * Base64 read as Python's `base64.b64decode(data, validate=True)` reads it:
 * only the alphabet with padding at the end, and the padding checked as
 * binascii checks it. Padding after a whole group of four is let through,
 * and spare bits in the last character are dropped, as Python does.
 */
export class StrictBase64 {
  /** The bytes, or null when Python would raise binascii.Error. */
  static decode(text: string): Uint8Array | null {
    if (!SHAPE.test(text)) return null;
    const padding = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
    const digits = text.length - padding;
    const left = digits % 4;
    if (left === 1) return null;
    if (left === 2 && padding < 2) return null;
    if (left === 3 && padding < 1) return null;
    const out = new Uint8Array(Math.floor((digits * 3) / 4));
    let bits = 0;
    let count = 0;
    let at = 0;
    for (let i = 0; i < digits; i++) {
      bits = (bits << 6) | (VALUES[text.charCodeAt(i)] ?? 0);
      count += 6;
      if (count >= 8) {
        count -= 8;
        out[at++] = (bits >> count) & 0xff;
        bits &= (1 << count) - 1;
      }
    }
    return out;
  }
}
