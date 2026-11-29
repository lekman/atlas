import { describe, expect, it } from "bun:test";

import { Travel } from "./travel";
import type { Trip, Vector } from "./types";
import { Vectors } from "./vectors";

const STAR: Vector = [0, 0, 0];
const STAR_RADIUS = 16;
const at = (radius: number, angle: number): Vector => [
  Math.cos(angle) * radius,
  0,
  Math.sin(angle) * radius,
];

/** The nearest the path comes to the star, sampled along it. */
const nearest = (trip: Trip) =>
  Math.min(
    ...Array.from({ length: 201 }, (_, i) =>
      Vectors.distance(Travel.position(trip, (trip.duration * i) / 200), STAR),
    ),
  );

describe("Travel", () => {
  it("sorts distances into the three tiers", () => {
    expect(Travel.tier(50)).toBe("local");
    expect(Travel.tier(500)).toBe("planet");
    expect(Travel.tier(2470)).toBe("star");
  });

  it("matches the approved durations: 25, 70 and 115 seconds", () => {
    expect(Travel.duration(31)).toBeCloseTo(24.9, 1);
    expect(Travel.duration(367)).toBeCloseTo(70, 0);
    expect(Travel.duration(2470)).toBeCloseTo(114.8, 1);
    expect(Travel.duration(1)).toBe(10);
  });

  it("flips at the midpoint and arrives on time", () => {
    const trip = Travel.plan([0, 0, 0], [500, 0, 0], null);
    expect(Travel.progress(trip, trip.duration / 2)).toBeCloseTo(0.5, 10);
    expect(Travel.flipped(trip, trip.duration * 0.49)).toBe(false);
    expect(Travel.flipped(trip, trip.duration * 0.5)).toBe(true);
    const [x, y, z] = Travel.position(trip, trip.duration);
    expect([x, Math.abs(y) < 1e-9, z]).toEqual([500, true, 0]);
    expect(Travel.position(trip, 0)).toEqual([0, 0, 0]);
  });

  it("arcs a local hop high and a long burn low", () => {
    expect(Travel.arc([0, 0, 0], [50, 0, 0], null)).toBeCloseTo(14, 10);
    expect(Travel.arc([0, 0, 0], [200, 0, 0], null)).toBe(16);
    expect(Travel.arc([0, 0, 0], [2000, 0, 0], null)).toBe(30);
  });

  it("never takes a ship through the star between any two planets", () => {
    const radii = [150, 180, 210, 255];
    let crossedWithoutArc = 0;
    for (const r1 of radii)
      for (const r2 of radii)
        for (let a = 0; a < 24; a++) {
          const from = at(r1, 0);
          const to = at(r2, Math.PI + ((a - 12) * Math.PI) / 48);
          const trip = Travel.plan(from, to, STAR);
          expect(nearest(trip)).toBeGreaterThan(STAR_RADIUS);
          if (nearest({ ...trip, arc: 0 }) <= STAR_RADIUS) crossedWithoutArc++;
        }
    expect(crossedWithoutArc).toBeGreaterThan(0);
  });
});
