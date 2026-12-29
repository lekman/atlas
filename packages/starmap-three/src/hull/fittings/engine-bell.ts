import { EngineThroat } from "./engine-throat";
import type { FittingMesh } from "./fitting-mesh";
import { FittingShapes } from "./fitting-shapes";
import type { Point } from "./points";

/** How many sides a bell has, and how many actuator struts. */
const BELL = { sides: 24, struts: 6 } as const;

/**
 * An engine bell with its inner structure, built in the mesh's current
 * frame with z pointing out of the engine: a flared nozzle with stiffening
 * ribs and actuator struts outside, and `EngineThroat` inside it.
 */
export class EngineBell {
  /** A bell `radius` metres across the lip's half width and `length` metres long. */
  static add(mesh: FittingMesh, radius: number, length: number): void {
    const [r, l] = [radius, length];
    const wall = (t: number) => r * (0.6 + 0.4 * Math.sqrt(t));
    const cuts = [0, 0.18, 0.42, 0.7, 1];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [t0, t1] = [cuts[k] ?? 0, cuts[k + 1] ?? 1];
      FittingShapes.tube(
        mesh.paint(k > 1 ? "soot" : "gunmetal", 0.85),
        [0, 0, t0 * l],
        [0, 0, t1 * l],
        [wall(t0), wall(t1)],
        BELL.sides,
      );
      if (k > 0) EngineBell.rib(mesh, t0 * l, wall(t0), r * 0.045);
    }
    EngineThroat.liner(mesh, (t) => wall(t) * (0.93 + 0.02 * t), l);
    EngineThroat.ring(mesh.paint("soot", 0.6), l, wall(1) * 0.95, wall(1));
    EngineThroat.add(mesh, r, l);
    mesh.paint("metal", 0.8);
    for (let s = 0; s < BELL.struts; s++) {
      const t = ((s + 0.5) / BELL.struts) * Math.PI * 2;
      const [c, n] = [Math.cos(t), Math.sin(t)];
      const foot: Point = [c * r * 0.92, n * r * 0.92, -l * 0.02];
      const reach = wall(0.5) * 1.03;
      const head: Point = [c * reach, n * reach, l * 0.5];
      FittingShapes.tube(mesh, foot, head, [r * 0.035, r * 0.03], 6);
    }
  }

  /** A stiffening rib round the outside of the bell at `z`. */
  private static rib(
    mesh: FittingMesh,
    z: number,
    r: number,
    thick: number,
  ): void {
    const outer = r + thick * 1.6;
    mesh.paint("metal", 0.8);
    const [a, b]: [Point, Point] = [
      [0, 0, z - thick],
      [0, 0, z + thick],
    ];
    FittingShapes.tube(mesh, a, b, [outer, outer], BELL.sides);
    EngineThroat.ring(mesh, z + thick, r, outer);
    EngineThroat.ring(mesh, z - thick, r, outer, true);
  }
}
