/** SHA-1 written out, so a line's ref is hashed without a crypto library or I/O. */
export class Sha1 {
  /** The SHA-1 of the text's UTF-8 bytes, as 40 lower-case hex digits (`hashlib.sha1(...).hexdigest()`). */
  static hex(text: string): string {
    const bytes = new TextEncoder().encode(text);
    const size = bytes.length;
    const blocks = ((size + 8) >> 6) + 1;
    const words = new Uint32Array(blocks * 16);
    for (let at = 0; at < size; at++)
      words[at >> 2] =
        (words[at >> 2] ?? 0) | ((bytes[at] ?? 0) << (24 - (at % 4) * 8));
    words[size >> 2] =
      (words[size >> 2] ?? 0) | (0x80 << (24 - (size % 4) * 8));
    words[blocks * 16 - 2] = Math.floor((size * 8) / 2 ** 32);
    words[blocks * 16 - 1] = (size * 8) >>> 0;
    const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
    for (let block = 0; block < words.length; block += 16)
      Sha1.block(state, words, block);
    return state.map((part) => part.toString(16).padStart(8, "0")).join("");
  }

  private static block(
    state: number[],
    words: Uint32Array,
    start: number,
  ): void {
    const schedule = new Uint32Array(80);
    for (let t = 0; t < 16; t++) schedule[t] = words[start + t] ?? 0;
    for (let t = 16; t < 80; t++) {
      const mixed =
        (schedule[t - 3] ?? 0) ^
        (schedule[t - 8] ?? 0) ^
        (schedule[t - 14] ?? 0) ^
        (schedule[t - 16] ?? 0);
      schedule[t] = Sha1.rotate(mixed, 1);
    }
    let [a, b, c, d, e] = state as [number, number, number, number, number];
    for (let t = 0; t < 80; t++) {
      let mix: number;
      let constant: number;
      if (t < 20) [mix, constant] = [(b & c) | (~b & d), 0x5a827999];
      else if (t < 40) [mix, constant] = [b ^ c ^ d, 0x6ed9eba1];
      else if (t < 60)
        [mix, constant] = [(b & c) | (b & d) | (c & d), 0x8f1bbcdc];
      else [mix, constant] = [b ^ c ^ d, 0xca62c1d6];
      const next =
        (Sha1.rotate(a, 5) + mix + e + constant + (schedule[t] ?? 0)) >>> 0;
      [e, d, c, b, a] = [d, c, Sha1.rotate(b, 30), a, next];
    }
    const added = [a, b, c, d, e];
    for (let at = 0; at < 5; at++)
      state[at] = ((state[at] ?? 0) + (added[at] ?? 0)) >>> 0;
  }

  private static rotate(value: number, by: number): number {
    return ((value << by) | (value >>> (32 - by))) >>> 0;
  }
}
