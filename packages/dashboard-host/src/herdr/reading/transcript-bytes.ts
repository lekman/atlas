/** A newline, as a byte. */
const NEWLINE = 10;
/** The bytes Python's `bytes.strip()` removes: ASCII whitespace. */
const ASCII_SPACE = new Set([9, 10, 11, 12, 13, 32]);

/** The bytes a transcript read gives, split as the Python host split them. */
export class TranscriptBytes {
  /**
   * The whole lines in a read that began at byte `start`, where they begin,
   * and where the next read should begin. A read that did not begin at an
   * earlier call's cursor starts one byte early, so the part up to the first
   * newline is a cut line, or only that newline. A last line without its
   * newline is still being written, so the cursor stays before it.
   */
  static completeLines(
    body: Uint8Array,
    start: number,
    after: number,
  ): [Uint8Array, number, number] {
    let rest = body;
    let from = start;
    if (from > 0 && from !== after) {
      const cut = rest.indexOf(NEWLINE);
      const dropped = cut < 0 ? rest.length : cut + 1;
      rest = rest.subarray(dropped);
      from += dropped;
    }
    const end = rest.lastIndexOf(NEWLINE) + 1;
    return [rest.subarray(0, end), from, from + end];
  }

  /** `out.split(b"\n", most)`: at most `most` splits, so at most `most + 1` parts. */
  static split(out: Uint8Array, most: number): Uint8Array[] {
    const parts: Uint8Array[] = [];
    let at = 0;
    while (parts.length < most) {
      const found = out.indexOf(NEWLINE, at);
      if (found < 0) break;
      parts.push(out.subarray(at, found));
      at = found + 1;
    }
    parts.push(out.subarray(at));
    return parts;
  }

  /** `bytes.isdigit()`: one or more ASCII digits and nothing else. */
  static isDigits(bytes: Uint8Array | undefined): boolean {
    if (!bytes || bytes.length === 0) return false;
    return bytes.every((byte) => byte >= 48 && byte <= 57);
  }

  /** Bytes as UTF-8 text, with a replacement character for each bad sequence and a byte order mark kept, as Python decodes. */
  static text(bytes: Uint8Array | undefined): string {
    return new TextDecoder("utf-8", { ignoreBOM: true }).decode(
      bytes ?? new Uint8Array(),
    );
  }

  /** The lines of whole lines that hold more than whitespace, each as text. */
  static lines(complete: Uint8Array): string[] {
    return TranscriptBytes.split(complete, Number.POSITIVE_INFINITY)
      .filter((line) => line.some((byte) => !ASCII_SPACE.has(byte)))
      .map((line) => TranscriptBytes.text(line));
  }
}
