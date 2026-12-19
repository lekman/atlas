// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { BufferGeometry } from "three";

import { BAND } from "./band-colour";
import { FLANK } from "./carrier-flanks";
import { CarrierHull } from "./carrier-hull";
import { POD, PYLONS } from "./carrier-pods";
import type { HullLevel } from "./hull-detail";
import { HullShapes } from "./hull-shape";

const LEVELS: HullLevel[] = [0, 1, 2];
const built = LEVELS.map((level) => CarrierHull.geometry(level));

/** The triangles of `geometry`, each as three points. */
const triangles = (geometry: BufferGeometry) => {
  const position = geometry.getAttribute("position");
  const out: [number, number, number][][] = [];
  for (let i = 0; i < position.count; i += 3)
    out.push(
      [0, 1, 2].map((k) => [
        position.getX(i + k),
        position.getY(i + k),
        position.getZ(i + k),
      ]),
    );
  return out;
};

/**
 * Edges walked one way, less the same edges walked back. Every part is a
 * closed surface wound one way round, so each edge is walked once each way
 * and every count comes to zero; a gap in a cap or a face turned inward
 * leaves a count over.
 */
const openEdges = (geometry: BufferGeometry) => {
  const key = (p: number[]) => p.map((v) => Math.round(v * 1000) + 0).join(",");
  const count = new Map<string, number>();
  for (const triangle of triangles(geometry))
    for (let k = 0; k < 3; k++) {
      const a = key(triangle[k]!);
      const b = key(triangle[(k + 1) % 3]!);
      const [edge, step] = a < b ? [`${a}|${b}`, 1] : [`${b}|${a}`, -1];
      count.set(edge, (count.get(edge) ?? 0) + step);
    }
  return [...count.values()].filter((n) => n !== 0).length;
};

/** The volume a closed geometry holds, positive when its faces point out. */
const volume = (geometry: BufferGeometry) =>
  triangles(geometry).reduce(
    (sum, [a, b, c]) =>
      sum +
      (a![0] * (b![1] * c![2] - b![2] * c![1]) -
        a![1] * (b![0] * c![2] - b![2] * c![0]) +
        a![2] * (b![0] * c![1] - b![1] * c![0])) /
        6,
    0,
  );

describe("CarrierHull", () => {
  const shape = HullShapes.of(built[0]!);

  it("is the Anvil: about 630 metres, broader than it is tall", () => {
    expect(shape.length).toBeGreaterThan(CarrierHull.LENGTH);
    expect(shape.length).toBeLessThan(CarrierHull.LENGTH + 12);
    expect(shape.width).toBeGreaterThan(240);
    expect(shape.width).toBeGreaterThan(shape.height * 1.5);
  });

  it("keeps to its triangle budget at each level, fewer at each coarser one", () => {
    const counts = built.map((g) => HullShapes.of(g).triangles);
    expect(counts[0]).toBeLessThanOrEqual(4000);
    expect(counts[1]).toBeLessThanOrEqual(1500);
    expect(counts[2]).toBeLessThanOrEqual(600);
    expect(counts[1]).toBeLessThan(counts[0]!);
    expect(counts[2]).toBeLessThan(counts[1]!);
  });

  it("closes every part, its caps included, with every face pointing out, at every level", () => {
    for (const geometry of built) {
      expect(openEdges(geometry)).toBe(0);
      expect(volume(geometry)).toBeGreaterThan(0);
    }
  });

  it("holds each pod to the hull on pylons at every level, so no pod floats free", () => {
    const inner = POD.x - POD.w;
    expect(PYLONS.x0).toBeLessThan(FLANK.x);
    expect(PYLONS.x1).toBeGreaterThan(inner);
    for (const geometry of built)
      for (const side of [1, -1]) {
        const across = triangles(geometry).filter((t) => {
          const xs = t.map(([x]) => x * side);
          return Math.min(...xs) < FLANK.x && Math.max(...xs) > inner;
        });
        expect(across.length).toBeGreaterThan(0);
      }
  });

  it("lays the status band across the full-width hull, ahead of the pods", () => {
    const radius = CarrierHull.LENGTH / 2;
    const [start, end] = [BAND.start * radius, BAND.end * radius];
    expect(POD.z1).toBeLessThan(start);
    for (const geometry of built) {
      const flank = triangles(geometry).filter((t) => {
        const zs = t.map(([, , z]) => z);
        const reach = Math.max(...t.map(([x]) => Math.abs(x)));
        return (
          Math.min(...zs) < start && Math.max(...zs) > end && reach >= FLANK.x
        );
      });
      expect(flank.length).toBeGreaterThan(0);
    }
  });

  it("lights its drives, ports and bridge up close, and stays mostly plating", () => {
    expect(shape.lit).toBeGreaterThan(0);
    expect(shape.lit).toBeLessThan(0.25);
  });
});
