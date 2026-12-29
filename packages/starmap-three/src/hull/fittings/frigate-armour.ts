import { FrigateHull } from "../frigate-hull";
import type { FittingMesh } from "./fitting-mesh";
import type { Plating } from "./fitting-plates";
import { FittingShapes } from "./fitting-shapes";
import { FittingSkins } from "./fitting-skins";
import { Points } from "./points";

/** The frigate's plating: plates about four metres across, a third of a metre proud of the skin. */
const PLATES: Plating = {
  cell: 4.2,
  lift: 0.36,
  gap: 0.34,
  bevel: 0.11,
  seed: 108,
  scorch: [-44, -24],
  bare: 0.03,
};

/** The spinal cannon: its height above the hull's middle line, and its radius at `z`. */
const BARREL = { y: 2.6, radius: (z: number) => 5.4 - (z + 29.7) / 65.7 };

/** The seven accelerator rings: where the first starts, the step to the next, and each one's length. */
const RINGS = { first: -21.7, step: 57.7 / 6, long: 2.4, count: 7 } as const;

/**
 * The Ion frigate's armour up close: plates over the slim hull, jackets
 * round the cannon between its accelerator rings, coil housings round each
 * ring, and plates on the engine blocks, the dorsal pylon, the bridge and
 * the port sponson. Every number is the hull's own, from `FrigateHull`.
 */
export class FrigateArmour {
  /** Adds the armour to `mesh`. */
  static add(mesh: FittingMesh): void {
    FittingSkins.loft(
      mesh,
      FrigateHull.stations(),
      FrigateHull.SECTION,
      PLATES,
    );
    FrigateArmour.cannon(mesh);
    mesh.mirror(() => {
      FittingSkins.box(
        mesh,
        [7.5, 1, -30],
        [4.6, 4.4, 18],
        ["x+", "y+", "y-"],
        { ...PLATES, seed: 31 },
      );
      FittingSkins.box(
        mesh,
        [7.5, 1, -10],
        [3.4, 3.4, 6],
        ["x+", "y+", "y-", "z+"],
        { ...PLATES, cell: 3.2, seed: 32 },
      );
    });
    FittingSkins.box(
      mesh,
      [0, 6.5, -34],
      [3.2, 3.6, 12],
      ["x+", "x-", "y+", "z+"],
      { ...PLATES, cell: 3.4, seed: 33 },
    );
    FittingSkins.box(
      mesh,
      [4.2, 8.4, 6],
      [3, 2.4, 6.5],
      ["x+", "x-", "y+", "z-"],
      { ...PLATES, cell: 2.6, lift: 0.26, seed: 34 },
    );
    FittingSkins.box(
      mesh,
      [-14.5, -1, -4],
      [3.2, 3, 11],
      ["x-", "y+", "y-", "z+", "z-"],
      { ...PLATES, cell: 3.2, seed: 35 },
    );
  }

  /** Jackets between the accelerator rings, coil housings round each ring, and plates on the muzzle's flare. */
  private static cannon(mesh: FittingMesh): void {
    const { y, radius } = BARREL;
    for (let k = 0; k < RINGS.count; k++) {
      const z = RINGS.first + k * RINGS.step;
      const r = 6.6 - (k / 6) * 1.2;
      FrigateArmour.coils(mesh, z + RINGS.long / 2, r);
      if (k + 1 === RINGS.count) continue;
      const [z0, z1] = [z + 3.4, z + RINGS.step - 0.3];
      FittingSkins.tube(mesh, [0, y], [z0, z1], [radius(z0), radius(z1)], 18, {
        ...PLATES,
        cell: 3.1,
        lift: 0.3,
        seed: 60 + k,
      });
    }
    FittingSkins.tube(mesh, [0, y], [36.2, 44.8], [4.6, 6.2], 18, {
      ...PLATES,
      cell: 3,
      seed: 70,
    });
  }

  /** Twelve coil housings round the accelerator ring at `z`, of radius `r`. */
  private static coils(mesh: FittingMesh, z: number, r: number): void {
    for (let i = 0; i < 12; i++) {
      const t = ((i + 0.5) / 12) * Math.PI * 2;
      const out = [Math.sin(t), Math.cos(t), 0] as const;
      const frame = Points.frame(
        Points.add([0, BARREL.y, z], out, r * 0.97),
        out,
        [0, 0, 1],
      );
      mesh.at(frame, { depth: 0.4 }, () => {
        FittingShapes.block(
          mesh.paint("gunmetal", 0.85),
          [0, 0],
          [r * 0.19, 0.95],
          [0, 0.6],
          0.16,
        );
        FittingShapes.block(
          mesh.paint("metal", 0.9),
          [0, 0],
          [r * 0.09, 0.5],
          [0.6, 0.82],
          0.07,
        );
      });
    }
  }
}
