// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { HullLevel } from "./hull-detail";
import type { HullKit } from "./hull-kit";

/** Where the carrier's flank is flat: its distance out from the middle, and the span along the hull the armour covers. */
export const FLANK = { x: 62, z0: -262, z1: 132 } as const;

/** The armour's three rows up the flank: the middle of each and its half height. */
export const ROWS = [
  [-11, 4.5],
  [-0.5, 4.5],
  [9.5, 3.5],
] as const;

/** The armour plates along each row. */
export const PLATES = 8;
/** The gap between two plates of a row, where a frame shows. */
export const GAP = 5;

/**
 * The carrier's flanks: three rows of armour plates stand off the hull,
 * with a frame rising through each gap between two plates and a rail along
 * each gap between two rows, which gives the flank its ribbed look. The
 * hull shows dark between the rows. Up close every plate and frame is
 * there; at the middle level each row is one long plate, and from afar the
 * flanks are left plain, since ribs under a pixel would only shimmer.
 */
export class CarrierFlanks {
  /** Adds both flanks to `kit` at detail `level`. */
  static add(kit: HullKit, level: HullLevel): void {
    if (level === 2) return;
    kit.mirror(() => CarrierFlanks.side(kit, level));
  }

  /** The starboard flank. */
  private static side(kit: HullKit, level: HullLevel): void {
    const { x, z0, z1 } = FLANK;
    const middle = (z0 + z1) / 2;
    const half = (z1 - z0) / 2;
    for (let r = 0; r + 1 < ROWS.length; r++) {
      const y =
        (ROWS[r]![0] + ROWS[r]![1] + ROWS[r + 1]![0] - ROWS[r + 1]![1]) / 2;
      kit.box([x + 0.2, y, middle], [0.4, 1.4, half], "dark", 0.5);
      kit.box([x + 2.2, y, middle], [1.6, 0.6, half + 2], "gunmetal", 0.8);
    }
    if (level === 1) {
      for (const [y, h] of ROWS)
        kit.box([x + 1.2, y, middle], [1.4, h, half], "plate", 0.9);
      return;
    }
    const length = (z1 - z0 - (PLATES - 1) * GAP) / PLATES;
    for (let p = 0; p < PLATES; p++) {
      const z = z0 + p * (length + GAP) + length / 2;
      for (const [y, h] of ROWS)
        kit.box([x + 1.2, y, z], [1.4, h, length / 2], "plate", 0.9);
      // Lit ports along the top row on every other plate.
      if (p % 2 === 1)
        kit.box(
          [x + 2.7, ROWS[2][0], z],
          [0.15, 0.45, length * 0.2],
          "window",
          1,
        );
    }
    for (let p = 0; p <= PLATES; p++) {
      const z = z0 - GAP / 2 + p * (length + GAP);
      kit.box([x + 1.6, -1.25, z], [2.2, 14.75, 1.3], "gunmetal", 0.75);
    }
  }
}
