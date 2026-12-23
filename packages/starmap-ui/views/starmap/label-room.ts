import { LabelSize } from "./label-size";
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

/** The space kept between two labels, so neither touches the other. */
const SPACE = 4;

/**
 * Keeps the labels on the Star Map apart, and clear of the panels over it.
 * Each label tries its own side first, then the other side of its body;
 * a label with room on neither side is left out for this frame. The
 * left side counts only when the label fits inside the map's left edge. Clients
 * are placed first, then agents, workstreams and tasks, and within a kind
 * the clearest label first, so a crowd drops tasks before it drops a
 * client. Sizes are estimated from the text, as the real ones are known
 * only after drawing.
 */
export class LabelRoom {
  /** The box a label covers on one side of its body. */
  static box(label: PlacedLabel, side: LabelSide): Box {
    const { width, height } = LabelSize.of(label);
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
      const side = (["right", "left"] as const).find((s) => {
        const box = LabelRoom.box(label, s);
        const inside = s === "right" || box.left >= 0;
        return inside && !taken.some((t) => LabelRoom.overlap(t, box));
      });
      if (!side) continue;
      taken.push(LabelRoom.box(label, side));
      kept.set(index, { ...label, side });
    }
    return labels.flatMap((_, index) => kept.get(index) ?? []);
  }
}
