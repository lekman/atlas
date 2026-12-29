import type { FittingMesh } from "./fitting-mesh";
import { type Point, Points } from "./points";

/** How a tube is closed and which way its wall faces. */
export interface TubeOptions {
  /** Close the far end, the near end, or both. */
  caps?: "far" | "near" | "both";
  /** Face the wall inward, for the inside of a bell or a duct. */
  inside?: boolean;
}

/**
 * The solid shapes fittings are made of, written into a `FittingMesh` in
 * its current frame: a block with a bevelled top, a box bevelled on every
 * edge, and a round tube with smooth sides. Bevels are real faces, so
 * each edge catches the light as a thin bright line, which is most of
 * what makes plating read as plating up close.
 */
export class FittingShapes {
  /**
   * A block standing on the hull: from height `y[0]` up to `y[1]`, centred
   * at x, z with half sizes `half`, its top edges cut by a bevel `bevel`
   * wide. It has no underside, since it sits on the skin.
   */
  static block(
    mesh: FittingMesh,
    at: readonly [number, number],
    half: readonly [number, number],
    y: readonly [number, number],
    bevel: number,
  ): void {
    const b = Math.min(
      bevel,
      half[0] * 0.45,
      half[1] * 0.45,
      (y[1] - y[0]) * 0.9,
    );
    const ring = (inset: number, height: number): Point[] =>
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].map(([sx, sz]) => [
        at[0] + (sx as number) * (half[0] - inset),
        height,
        at[1] + (sz as number) * (half[1] - inset),
      ]);
    const [foot, shoulder, top] = [
      ring(0, y[0]),
      ring(0, y[1] - b),
      ring(b, y[1]),
    ];
    mesh.quad(...(top as [Point, Point, Point, Point]));
    FittingShapes.skirt(mesh, top, shoulder);
    FittingShapes.skirt(mesh, shoulder, foot);
  }

  /** The band of quads between two rings of the same count, `upper` inside or above `lower`. */
  static skirt(
    mesh: FittingMesh,
    upper: readonly Point[],
    lower: readonly Point[],
  ): void {
    for (let i = 0; i < upper.length; i++) {
      const j = (i + 1) % upper.length;
      mesh.quad(
        upper[i] as Point,
        lower[i] as Point,
        lower[j] as Point,
        upper[j] as Point,
      );
    }
  }

  /**
   * A round tube from `a` to `b`, its radius going from `r[0]` to `r[1]`,
   * with `sides` sides shaded smooth.
   */
  static tube(
    mesh: FittingMesh,
    a: Point,
    b: Point,
    r: readonly [number, number],
    sides: number,
    options: TubeOptions = {},
  ): void {
    const w = Points.unit(Points.sub(b, a));
    const u = Points.unit(
      Points.cross(w, Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]),
    );
    const v = Points.cross(w, u);
    const slope =
      (r[0] - r[1]) / Math.max(1e-6, Math.hypot(...Points.sub(b, a)));
    const face = options.inside ? -1 : 1;
    const spoke = (i: number): Point => {
      const t = (i / sides) * Math.PI * 2;
      return Points.add(Points.add([0, 0, 0], u, Math.cos(t)), v, Math.sin(t));
    };
    for (let i = 0; i < sides; i++) {
      const [s0, s1] = [spoke(i), spoke(i + 1)];
      const [n0, n1] = [s0, s1].map((s) =>
        Points.add(Points.add([0, 0, 0], s, face), w, slope * face),
      );
      const corners = [
        Points.add(a, s0, r[0]),
        Points.add(a, s1, r[0]),
        Points.add(b, s1, r[1]),
        Points.add(b, s0, r[1]),
      ];
      const order = options.inside ? [3, 2, 1, 0] : [0, 1, 2, 3];
      mesh.round(
        order.map((k) => corners[k] as Point),
        order.map((k) => (k === 0 || k === 3 ? n0 : n1) as Point),
      );
      if (options.caps === "far" || options.caps === "both")
        mesh.tri(b, corners[3] as Point, corners[2] as Point);
      if (options.caps === "near" || options.caps === "both")
        mesh.tri(a, corners[1] as Point, corners[0] as Point);
    }
  }
}
