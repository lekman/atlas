import { Seeded } from "../../random";
import type { Finish } from "../hull-kit";
import type { FittingMesh } from "./fitting-mesh";
import { FittingShapes } from "./fitting-shapes";
import { type Point, Points } from "./points";

/** How a surface is plated: the size of a plate, how high it stands, the gap between two, the bevel, and the seed for its variety. */
export interface Plating {
  /** The length of a plate's side, about, in metres. */
  cell: number;
  /** How far a plate's top stands off the hull. */
  lift: number;
  gap: number;
  bevel: number;
  seed: number;
  /** The share of plates left out, so the hull shows in a recess. */
  bare?: number;
  /** Where engine heat has marked the plates: all of them aft of the first z, none ahead of the second. */
  scorch?: readonly [number, number];
}

/** The finishes plates take, most of them plain plating. */
const FINISHES: readonly Finish[] = [
  "panel",
  "panel",
  "panel",
  "armour",
  "panel",
  "gunmetal",
  "armour",
  "panel",
  "plate",
];

/** How often a plate is two cells wide, or two long. */
const DOUBLE = 0.3;

/**
 * Layered armour: plates laid over a hull's faces, each with a bevelled
 * edge and a V-shaped gap to its neighbour that goes down to the skin, so
 * the gaps are real grooves that shade and shift as the hull turns. Plates
 * differ in size, height and finish, by a seed, and some are left out so a
 * dark recess shows.
 */
export class FittingPlates {
  /** Plates over the quad `a b c d`, anticlockwise seen from outside, cut into about square cells. */
  static face(
    mesh: FittingMesh,
    corners: readonly [Point, Point, Point, Point],
    plating: Plating,
    random: Seeded = new Seeded(plating.seed),
  ): void {
    const [a, b, c, d] = corners;
    const span = (p: Point, q: Point) => Math.hypot(...Points.sub(q, p));
    const wide = (span(a, b) + span(d, c)) / 2;
    const long = (span(a, d) + span(b, c)) / 2;
    if (wide < plating.gap * 3 || long < plating.gap * 3) return;
    const nu = Math.max(1, Math.round(wide / plating.cell));
    const nv = Math.max(1, Math.round(long / plating.cell));
    const at = (s: number, t: number) =>
      Points.lerp(Points.lerp(a, b, s), Points.lerp(d, c, s), t);
    const taken = new Set<number>();
    const free = (i: number, j: number) =>
      i < nu && j < nv && !taken.has(i * nv + j);
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        if (!free(i, j)) continue;
        // Some plates span two cells, so the armour is not a plain grid.
        const du = random.next() < DOUBLE && free(i + 1, j) ? 2 : 1;
        const fits = free(i, j + 1) && (du === 1 || free(i + 1, j + 1));
        const dv = random.next() < DOUBLE && fits ? 2 : 1;
        for (let a = 0; a < du; a++)
          for (let b = 0; b < dv; b++) taken.add((i + a) * nv + j + b);
        const cell = (s: number, t: number) =>
          at((i + s * du) / nu, (j + t * dv) / nv);
        const size = [(wide / nu) * du, (long / nv) * dv] as const;
        FittingPlates.plate(mesh, cell, size, plating, random);
      }
  }

  /** One plate over the cell `at(0..1, 0..1)`, `size` metres across and along. */
  private static plate(
    mesh: FittingMesh,
    at: (s: number, t: number) => Point,
    size: readonly [number, number],
    plating: Plating,
    random: Seeded,
  ): void {
    const n = Points.unit(
      Points.cross(
        Points.sub(at(1, 0), at(0, 0)),
        Points.sub(at(0, 1), at(0, 0)),
      ),
    );
    const [pick, height, bare] = [random.next(), random.next(), random.next()];
    const lift = plating.lift * (0.72 + 0.56 * height);
    const ring = (inset: number, up: number): Point[] => {
      const [u, v] = [inset / size[0], inset / size[1]];
      return [
        [u, v],
        [1 - u, v],
        [1 - u, 1 - v],
        [u, 1 - v],
      ].map(([s, t]) => Points.add(at(s as number, t as number), n, up));
    };
    mesh.rise(n, Points.dot(at(0.5, 0.5), n) - plating.lift * 0.6);
    const foot = ring(0, 0.03);
    if (bare < (plating.bare ?? 0)) {
      mesh.paint("dark", 0.5).quad(...(foot as [Point, Point, Point, Point]));
      return;
    }
    const half = plating.gap / 2;
    const [shoulder, top] = [
      ring(half, lift - plating.bevel),
      ring(half + plating.bevel, lift),
    ];
    const [hot, cool] = plating.scorch ?? [0, 0];
    const burnt = (cool - at(0.5, 0.5)[2]) / (cool - hot || 1);
    const scorched = plating.scorch && height * 0.8 + 0.1 < burnt;
    const plain = FINISHES[Math.floor(pick * FINISHES.length)] ?? "plate";
    const finish = scorched ? (pick < 0.5 ? "soot" : "heat") : plain;
    mesh.paint(finish, 1).quad(...(top as [Point, Point, Point, Point]));
    FittingShapes.skirt(mesh.paint(finish, 0.92), top, shoulder);
    FittingShapes.skirt(mesh.paint("dark", 0.42), shoulder, foot);
  }
}
