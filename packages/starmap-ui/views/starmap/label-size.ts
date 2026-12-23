import type { PlacedLabel } from "./labels";

/** A label wraps at this width, as `LabelOverlay` sets it. */
const WIDTH = 240;

/** The hairline and padding on a label's leader side. */
const PAD = 9;

/** A title shows at most this many lines. */
const LINES = 3;

/**
 * The width of one character, measured on the console's face: 12 px
 * tracked caps for a client, 13 px for any other title, and 11 px tracked
 * caps for the words underneath.
 */
const CHARACTER = { system: 10, title: 7, detail: 8.8 } as const;

/** The height of a title line, and of the words underneath with their margin. */
const LINE = { system: 15, title: 16.25, detail: 16.3 } as const;

/** The height of each further line of the words underneath, 11 px at 1.3. */
const DETAIL_LINE = 14.3;

/** How much room a label's text takes on the map, estimated before it is drawn. */
export class LabelSize {
  /** The estimated size of a label, in CSS pixels. */
  static of(label: Pick<PlacedLabel, "kind" | "text" | "detail">): {
    width: number;
    height: number;
  } {
    const system = label.kind === "system";
    const character = CHARACTER[system ? "system" : "title"];
    const title = label.text.length * character;
    const detail = label.detail.length * CHARACTER.detail;
    const lines = Math.min(LINES, LabelSize.lines(label.text, character));
    // A ship's own name, under its agent's, can wrap as the title does.
    const details = LabelSize.lines(label.detail, CHARACTER.detail);
    return {
      width: Math.min(WIDTH, Math.max(title, detail)) + PAD,
      height:
        lines * LINE[system ? "system" : "title"] +
        LINE.detail +
        (details - 1) * DETAIL_LINE,
    };
  }

  /**
   * How many lines a title takes when it wraps at spaces within the wrap
   * width, as the browser wraps it; a word wider than a line breaks
   * anywhere, so it takes as many lines as its width needs.
   */
  static lines(text: string, character: number): number {
    const across = Math.floor(WIDTH / character);
    let lines = 1;
    let used = 0;
    for (const word of text.split(" ")) {
      const needed = used ? used + 1 + word.length : word.length;
      if (needed <= across) {
        used = needed;
        continue;
      }
      const start = used ? 1 : 0;
      lines += start + Math.ceil(word.length / across) - 1;
      used = word.length % across || across;
    }
    return lines;
  }
}
