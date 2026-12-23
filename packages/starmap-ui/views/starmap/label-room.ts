import type { PlacedLabel } from "./labels";

/** A box on the map, in CSS pixels from the map's top left corner. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Which side of its body a label hangs on. */
export type LabelSide = "right" | "left";

/** In a crowd, clients keep their names first, then agents, workstreams and tasks. */
const RANK: Readonly<Record<PlacedLabel["kind"], number>> = {
  system: 0,
  ship: 1,
  planet: 2,
  task: 3,
};

/** The gap between a body and its label, as `LabelPlaces.transform` sets it. */
const OFFSET = 14;

/** A label is lifted by this share of its height, as `LabelPlaces.transform` sets it. */
const LIFT = 1.3;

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
const CHARACTER = { system: 10, title: 7, detail: 7.8 } as const;

/** The height of a title line, and of the words underneath with their margin. */
const LINE = { system: 15, title: 16.25, detail: 16.3 } as const;

/** The space kept between two labels, so neither touches the other. */
const SPACE = 4;

/**
 * Keeps the labels on the Star Map apart, and clear of the panels over it.
 * Each label tries its own side first, then the other side of its body;
 * a label with room on neither side is left out for this frame. Clients
 * are placed first, then agents, workstreams and tasks, and within a kind
 * the clearest label first, so a crowd drops tasks before it drops a
 * client. Sizes are estimated from the text, as the real ones are known
 * only after drawing.
 */
export class LabelRoom {
  /** The estimated size of a label, in CSS pixels. */
  static size(label: Pick<PlacedLabel, "kind" | "text" | "detail">): {
    width: number;
    height: number;
  } {
    const system = label.kind === "system";
    const title = label.text.length * CHARACTER[system ? "system" : "title"];
    const detail = label.detail.length * CHARACTER.detail;
    const lines = Math.min(LINES, Math.max(1, Math.ceil(title / WIDTH)));
    return {
      width: Math.min(WIDTH, Math.max(title, detail)) + PAD,
      height: lines * LINE[system ? "system" : "title"] + LINE.detail,
    };
  }

  /** The box a label covers on one side of its body. */
  static box(label: PlacedLabel, side: LabelSide): Box {
    const { width, height } = LabelRoom.size(label);
    const top = label.y - height * LIFT;
    const left = side === "right" ? label.x + OFFSET : label.x - OFFSET - width;
    return { left, top, right: left + width, bottom: top + height };
  }

  /** Whether two boxes come closer than the space kept between labels. */
  static overlap(a: Box, b: Box): boolean {
    return (
      a.left < b.right + SPACE &&
      b.left < a.right + SPACE &&
      a.top < b.bottom + SPACE &&
      b.top < a.bottom + SPACE
    );
  }

  /** The labels that fit, each with the side it hangs on, in their first order. */
  static settle(
    labels: readonly PlacedLabel[],
    clear: readonly Box[] = [],
  ): PlacedLabel[] {
    const taken = [...clear];
    const kept = new Map<number, PlacedLabel>();
    const order = labels
      .map((label, index) => ({ label, index }))
      .sort(
        (a, b) =>
          RANK[a.label.kind] - RANK[b.label.kind] ||
          b.label.opacity - a.label.opacity ||
          a.index - b.index,
      );
    for (const { label, index } of order) {
      const side = (["right", "left"] as const).find(
        (s) =>
          !taken.some((t) => LabelRoom.overlap(t, LabelRoom.box(label, s))),
      );
      if (!side) continue;
      taken.push(LabelRoom.box(label, side));
      kept.set(index, { ...label, side });
    }
    return labels.flatMap((_, index) => kept.get(index) ?? []);
  }
}
