import { FittingBox } from "./fitting-box";
import type { FittingMesh } from "./fitting-mesh";
import { FittingShapes } from "./fitting-shapes";
import type { Point } from "./points";

/**
 * The fittings that stand on a hull, each built in the mesh's current
 * frame with y up out of the skin and z along the part: gun turrets, masts,
 * vents, hatches, pipe runs and running lights. Sizes are in metres, so
 * each class scales its fittings to its own hull. Lights are a neutral
 * white, since a status hue means a status and nothing else.
 */
export class FittingParts {
  /** A turret `size` metres across: a ring, a bevelled house, a mantlet, and `barrels` barrels along z. */
  static turret(mesh: FittingMesh, size: number, barrels = 2): void {
    const s = size / 2;
    FittingShapes.tube(
      mesh.paint("gunmetal", 0.75),
      [0, 0, 0],
      [0, s * 0.3, 0],
      [s * 1.1, s],
      14,
      { caps: "far" },
    );
    FittingShapes.block(
      mesh.paint("armour", 0.95),
      [0, -s * 0.12],
      [s * 0.78, s * 0.9],
      [s * 0.3, s * 0.95],
      s * 0.2,
    );
    FittingBox.add(
      mesh.paint("dark", 0.7),
      [0, s * 0.62, s * 0.84],
      [s * 0.6, s * 0.2, s * 0.1],
      s * 0.03,
    );
    for (let k = 0; k < barrels; k++) {
      const x = (k - (barrels - 1) / 2) * s * 0.5;
      const from: Point = [x, s * 0.62, s * 0.9];
      FittingShapes.tube(
        mesh.paint("metal", 0.9),
        from,
        [x, s * 0.62, s * 2.5],
        [s * 0.1, s * 0.075],
        8,
      );
      FittingShapes.tube(
        mesh.paint("dark", 0.8),
        [x, s * 0.62, s * 2.35],
        [x, s * 0.62, s * 2.62],
        [s * 0.125, s * 0.125],
        8,
        { caps: "both" },
      );
    }
    FittingBox.add(
      mesh.paint("metal", 0.85),
      [-s * 0.4, s * 1.02, -s * 0.35],
      [s * 0.16, s * 0.08, s * 0.22],
      s * 0.03,
    );
  }

  /** A mast `height` metres tall with two yards and a light at its top. */
  static mast(mesh: FittingMesh, height: number): void {
    const r = height * 0.022;
    FittingShapes.tube(
      mesh.paint("metal", 0.85),
      [0, 0, 0],
      [0, height, 0],
      [r * 1.8, r * 0.7],
      8,
      { caps: "far" },
    );
    for (const [at, half] of [
      [0.55, 0.2],
      [0.78, 0.12],
    ] as const)
      FittingBox.add(
        mesh,
        [0, height * at, 0],
        [height * half, r * 0.7, r * 0.7],
        r * 0.2,
      );
    FittingShapes.tube(
      mesh.paint("gunmetal", 0.8),
      [0, height * 0.3, 0],
      [0, height * 0.36, 0],
      [r * 4, r * 4],
      10,
      { caps: "both" },
    );
    FittingBox.add(
      mesh.paint("lamp", 1),
      [0, height + r, 0],
      [r * 1.3, r * 1.3, r * 1.3],
    );
  }

  /** A dish `radius` metres across the rim, on a short post, looking up. */
  static dish(mesh: FittingMesh, radius: number): void {
    const r = radius;
    FittingShapes.tube(
      mesh.paint("gunmetal", 0.8),
      [0, 0, 0],
      [0, r * 0.7, 0],
      [r * 0.16, r * 0.12],
      8,
    );
    FittingShapes.tube(
      mesh.paint("armour", 0.9),
      [0, r * 0.7, 0],
      [0, r * 1.05, 0],
      [r * 0.12, r],
      16,
    );
    FittingShapes.tube(
      mesh.paint("metal", 0.6),
      [0, r * 0.72, 0],
      [0, r * 1.05, 0],
      [r * 0.1, r * 0.97],
      16,
      { inside: true },
    );
    FittingShapes.tube(
      mesh.paint("metal", 0.9),
      [0, r * 0.72, 0],
      [0, r * 1.35, 0],
      [r * 0.03, r * 0.03],
      6,
      { caps: "far" },
    );
  }
}
