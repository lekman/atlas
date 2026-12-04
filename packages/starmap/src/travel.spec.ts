import { describe, expect, it } from "bun:test";

import { PARKING } from "./fleet/types";
import { Travel } from "./travel";
import {
  BELT,
  PLANET_ORBITS,
  STAR_RADIUS,
  type Trip,
  type Vector,
} from "./types";
import { Vectors } from "./vectors";

const STAR: Vector = [0, 0, 0];
const at = (radius: number, angle: number): Vector => [
  Math.cos(angle) * radius,
  0,
  Math.sin(angle) * radius,
];

/** The nearest the path comes to a star, sampled along it. */
const nearest = (trip: Trip, star: Vector = STAR) =>
  Math.min(
    ...Array.from({ length: 1001 }, (_, i) =>
      Vectors.distance(Travel.position(trip, (trip.duration * i) / 1000), star),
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
    const trip = Travel.plan([0, 0, 0], [500, 0, 0], []);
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
          const trip = Travel.plan(from, to, [STAR]);
          expect(nearest(trip)).toBeGreaterThan(STAR_RADIUS);
          if (nearest({ ...trip, arc: 0 }) <= STAR_RADIUS) crossedWithoutArc++;
        }
    expect(crossedWithoutArc).toBeGreaterThan(0);
  });

  it("never takes a ship through the star to or from its parking ring, from any orbit or the belt", () => {
    // As ShipPlaces parks a ship at a star: slot s at this radius and angle s × 2.4.
    const parked = Array.from({ length: 6 }, (_, s) =>
      at(
        STAR_RADIUS + PARKING.star + PARKING.offset + PARKING.slot * s,
        s * 2.4,
      ),
    );
    for (const radius of [...PLANET_ORBITS, ...BELT])
      for (let a = 0; a < 48; a++)
        for (const spot of parked) {
          const out = at(radius, (a * Math.PI) / 24);
          for (const trip of [
            Travel.plan(out, spot, [STAR]),
            Travel.plan(spot, out, [STAR]),
          ])
            expect(nearest(trip)).toBeGreaterThan(STAR_RADIUS);
        }
  });

  it("never takes a ship through either star on a trip between systems", () => {
    const other: Vector = [-2470, 0, 0];
    const stars = [STAR, other];
    const parked = Array.from({ length: 9 }, (_, s) =>
      at(
        STAR_RADIUS + PARKING.star + PARKING.offset + PARKING.slot * s,
        s * 2.4,
      ),
    );
    const leaving = [
      ...parked,
      ...PLANET_ORBITS.flatMap((r) =>
        Array.from({ length: 24 }, (_, a) => at(r, (a * Math.PI) / 12)),
      ),
    ];
    for (const from of leaving)
      for (let a = 0; a < 12; a++) {
        const to = Vectors.add(other, at(BELT[0], (a * Math.PI) / 6));
        for (const trip of [
          Travel.plan(from, to, stars),
          Travel.plan(to, from, stars),
        ]) {
          expect(trip.tier).toBe("star");
          for (const star of stars)
            expect(nearest(trip, star)).toBeGreaterThan(STAR_RADIUS);
        }
      }
  });
});
