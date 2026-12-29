// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { Seeded } from "../random";
import type { HullLevel } from "./hull-detail";
import type { Finish, HullKit } from "./hull-kit";
import type { Profile } from "./hull-loft";

/** The spine's section: upright sides under a chamfered top. */
export const RIDGE: Profile = [
  [1, -1],
  [1, 0.3],
  [0.55, 1],
];

/** The spine's sections from tail to nose: where each sits, its half width and height, and how high its middle is. */
export const STATIONS = [
  { z: -262, w: 10, h: 6, y: 38 },
  { z: -240, w: 17, h: 11, y: 42 },
  { z: 110, w: 17, h: 11, y: 42 },
  { z: 150, w: 12, h: 7, y: 38.5 },
  { z: 168, w: 6, h: 3, y: 33.5 },
];

/** The spine's top, where the fittings stand. */
export const TOP = 53;

/** The finishes a fitting on the spine takes, in turn. */
const FITTINGS: readonly Finish[] = ["metal", "gunmetal", "plate", "gunmetal"];

/**
 * The raised spine along the carrier's back: a ridge from the stern to
 * past the middle, a conduit along each side of it, and a low bridge
 * toward the stern with lit windows. Up close the ridge carries small
 * fittings, laid out from a fixed seed so every carrier has the same ones,
 * and a mast and a sensor block stand to starboard, so the hull is not a
 * mirror image.
 */
export class CarrierSpine {
  /** Adds the spine and the bridge to `kit` at detail `level`. */
  static add(kit: HullKit, level: HullLevel): void {
    kit.loft(STATIONS, "plate", 0.9, RIDGE);
    if (level < 2)
      kit.mirror(() =>
        kit.tube([18, 44], [-232, 100], [2, 2], "gunmetal", 0.7, { sides: 6 }),
      );
    kit.box([0, TOP + 6, -140], [14, 6, 30], "plate", 0.85);
    if (level > 0) return;
    kit.box([0, TOP + 16, -146], [10, 4, 16], "plate", 0.9);
    kit.box([0, TOP + 17, -129.7], [8.5, 1.1, 0.4], "window", 1);
    kit.mirror(() =>
      kit.box([10.2, TOP + 17, -146], [0.3, 1, 12], "window", 1),
    );
    kit.tube([5, -150], [TOP + 20, TOP + 44], [1.2, 0.6], "metal", 0.8, {
      sides: 6,
      upright: true,
    });
    kit.box([-7, TOP + 22, -152], [2.5, 2, 3], "metal", 0.8);
    kit.box([0, TOP + 4, 60], [9, 4, 12], "gunmetal", 0.8);
    const random = new Seeded(11);
    for (let k = 0; k < 22; k++) {
      const z = -228 + k * 15 + random.between(-3, 3);
      if (z > -176 && z < -104) continue;
      const side = k % 2 ? 1 : -1;
      const half: [number, number, number] = [
        random.between(2, 5),
        random.between(1.5, 3.5),
        random.between(3, 6.5),
      ];
      const x = side * random.between(1, 9);
      kit.box([x, TOP + half[1], z], half, FITTINGS[k % 4]!, 0.75);
    }
  }
}
