import type { FittingMesh } from "./fitting-mesh";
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
      }
    if (b > 0) {
      FittingBox.edges(mesh, at, half, b);
      FittingBox.corners(mesh, at, half, b);
    }
  }

  /**
   * The twelve bevels, one quad for each edge, between the inset edges of
   * the two faces that meet there. Each is turned to face outwards.
   */
  private static edges(
    mesh: FittingMesh,
    at: Point,
    half: Point,
    b: number,
  ): void {
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ] as const)
      for (const si of [-1, 1])
        for (const sj of [-1, 1]) {
          const k = 3 - i - j;
          // On face `i` the edge sits `b` in along `j`; on face `j`, along `i`.
          const point = (onI: boolean, sk: number): Point => {
            const p = [0, 0, 0];
            p[i] =
              (at[i] as number) + si * ((half[i] as number) - (onI ? 0 : b));
            p[j] =
              (at[j] as number) + sj * ((half[j] as number) - (onI ? b : 0));
            p[k] = (at[k] as number) + sk * ((half[k] as number) - b);
            return p as unknown as Point;
          };
          const quad: [Point, Point, Point, Point] = [
            point(true, -1),
            point(true, 1),
            point(false, 1),
            point(false, -1),
          ];
          const outward = [0, 0, 0];
          outward[i] = si;
          outward[j] = sj;
          if (
            FittingBox.facing(quad).reduce(
              (sum, n, axis) => sum + n * (outward[axis] as number),
              0,
            ) < 0
          )
            quad.reverse();
          mesh.quad(...quad);
        }
  }

  /** The direction a quad faces when its corners run anticlockwise. */
  private static facing([a, b, c]: readonly Point[]): number[] {
    const u = [0, 1, 2].map((n) => (b?.[n] ?? 0) - (a?.[n] ?? 0));
    const v = [0, 1, 2].map((n) => (c?.[n] ?? 0) - (a?.[n] ?? 0));
    return [
      (u[1] ?? 0) * (v[2] ?? 0) - (u[2] ?? 0) * (v[1] ?? 0),
      (u[2] ?? 0) * (v[0] ?? 0) - (u[0] ?? 0) * (v[2] ?? 0),
      (u[0] ?? 0) * (v[1] ?? 0) - (u[1] ?? 0) * (v[0] ?? 0),
    ];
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
