import type { FittingMesh } from "./fitting-mesh";
import { FittingShapes } from "./fitting-shapes";
import type { Point } from "./points";

/**
 * A box bevelled on every edge, written into a `FittingMesh` in its
 * current frame. The bevels are real faces, so each edge catches the
 * light as a thin bright line.
 */
export class FittingBox {
  /** A box closed on every side, centred at `at` with half sizes `half`, every edge cut by `bevel`. */
  static add(mesh: FittingMesh, at: Point, half: Point, bevel = 0): void {
    const b = Math.min(bevel, ...half.map((h) => h * 0.45));
    for (const axis of [0, 1, 2])
      for (const side of [-1, 1]) {
        const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
        const corner = (su: number, sv: number, inset: number, out: number) => {
          const p = [0, 0, 0];
          p[axis] =
            (at[axis] as number) + side * ((half[axis] as number) - out);
          p[u] = (at[u] as number) + su * ((half[u] as number) - inset);
          p[v] = (at[v] as number) + sv * ((half[v] as number) - inset);
          return p as unknown as Point;
        };
        const turn =
          side > 0
            ? [1, 1, -1, 1, -1, -1, 1, -1]
            : [1, 1, 1, -1, -1, -1, -1, 1];
        const ring = (inset: number, out: number): Point[] =>
          [0, 2, 4, 6].map((k) =>
            corner(turn[k] as number, turn[k + 1] as number, inset, out),
          );
        const face = ring(b, 0);
        mesh.quad(...(face as [Point, Point, Point, Point]));
        if (b > 0) FittingShapes.skirt(mesh, face, ring(0, b));
      }
    if (b > 0) FittingBox.corners(mesh, at, half, b);
  }

  /** The eight small triangles where three bevels of a box meet. */
  private static corners(
    mesh: FittingMesh,
    at: Point,
    half: Point,
    b: number,
  ): void {
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const signs = [sx, sy, sz];
          const cut = (axis: number): Point =>
            signs.map(
              (s, k) =>
                (at[k] as number) +
                s * ((half[k] as number) - (k === axis ? 0 : b)),
            ) as unknown as Point;
          if (sx * sy * sz > 0) mesh.tri(cut(0), cut(1), cut(2));
          else mesh.tri(cut(0), cut(2), cut(1));
        }
  }
}
