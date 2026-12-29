import type { FittingMesh } from "./fitting-mesh";
import { FittingShapes } from "./fitting-shapes";
import type { Point } from "./points";

/** How many sides a bell has inside, and how many vanes and injectors. */
const THROAT = { sides: 24, vanes: 6, injectors: 8 } as const;

type Quad = [Point, Point, Point, Point];

/**
 * The inside of an engine bell, built in the mesh's current frame with z
 * pointing out of the engine: a wall that goes from glowing at the throat
 * to soot at the lip, a hot core, a ring of injectors round it, and vanes
 * across the throat. The glow is neutral white, as every engine's is.
 */
export class EngineThroat {
  /** The inner wall of a bell `length` long, its radius `wall(t)` from throat (0) to lip (1). */
  static liner(
    mesh: FittingMesh,
    wall: (t: number) => number,
    length: number,
  ): void {
    const cuts = [0, 0.18, 0.42, 0.7, 1];
    const finishes = ["ember", "heat", "soot", "soot"] as const;
    finishes.forEach((finish, k) => {
      const [t0, t1] = [cuts[k] ?? 0, cuts[k + 1] ?? 1];
      FittingShapes.tube(
        mesh.paint(finish, 0.55),
        [0, 0, t0 * length],
        [0, 0, t1 * length],
        [wall(t0), wall(t1)],
        THROAT.sides,
        { inside: true },
      );
    });
  }

  /** A flat ring at `z` between two radii, facing out of the engine, or into it when `back`. */
  static ring(
    mesh: FittingMesh,
    z: number,
    inner: number,
    outer: number,
    back = false,
  ): void {
    for (let i = 0; i < THROAT.sides; i++) {
      const at = (k: number, radius: number): Point => {
        const t = (k / THROAT.sides) * Math.PI * 2;
        return [Math.cos(t) * radius, Math.sin(t) * radius, z];
      };
      const ring: Quad = [
        at(i, inner),
        at(i + 1, inner),
        at(i + 1, outer),
        at(i, outer),
      ];
      if (!back) ring.reverse();
      mesh.quad(...ring);
    }
  }

  /** The throat of a bell of radius `r` and length `l`: core, injector plate out to `plate`, injectors and vanes. */
  static add(mesh: FittingMesh, r: number, l: number, plate = r * 0.57): void {
    const z = l * 0.05;
    const core: Point = [0, 0, z];
    FittingShapes.tube(
      mesh.paint("drive", 1),
      [0, 0, z - 0.01],
      core,
      [r * 0.24, r * 0.24],
      12,
      { caps: "far" },
    );
    EngineThroat.ring(mesh.paint("ember", 0.7), z, r * 0.24, r * 0.34);
    EngineThroat.ring(mesh.paint("soot", 0.55), z, r * 0.34, plate);
    for (let i = 0; i < THROAT.injectors; i++) {
      const t = (i / THROAT.injectors) * Math.PI * 2;
      const at: Point = [Math.cos(t) * r * 0.45, Math.sin(t) * r * 0.45, z];
      const tip: Point = [at[0], at[1], z + l * 0.1];
      const radii = [r * 0.075, r * 0.058] as const;
      FittingShapes.tube(mesh.paint("gunmetal", 0.7), at, tip, radii, 8);
      const glow: Point = [at[0], at[1], tip[2] - 0.01];
      const bore = [r * 0.04, r * 0.04] as const;
      FittingShapes.tube(mesh.paint("drive", 1), glow, tip, bore, 6, {
        caps: "far",
      });
    }
    mesh.paint("soot", 0.6);
    for (let v = 0; v < THROAT.vanes; v++)
      EngineThroat.vane(mesh, ((v + 0.5) / THROAT.vanes) * Math.PI * 2, r, l);
  }

  /** One vane across the throat, at angle `t` round it. */
  private static vane(mesh: FittingMesh, t: number, r: number, l: number) {
    const [c, n] = [Math.cos(t), Math.sin(t)];
    const [a, b, w, z] = [r * 0.3, r * 0.62, r * 0.02, l * 0.05];
    const p = (radius: number, depth: number, side: number): Point => [
      c * radius - n * w * side,
      n * radius + c * w * side,
      depth,
    ];
    for (const side of [-1, 1]) {
      const face: Quad = [
        p(a, z, side),
        p(b, z, side),
        p(b, l * 0.3, side),
        p(a, l * 0.22, side),
      ];
      if (side > 0) face.reverse();
      mesh.quad(...face);
    }
    mesh.quad(
      p(a, l * 0.22, -1),
      p(b, l * 0.3, -1),
      p(b, l * 0.3, 1),
      p(a, l * 0.22, 1),
    );
  }
}
