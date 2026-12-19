// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { DESIGNS } from "../types";
import { Hues } from "./hues";
import { LIGHTS, LOOKS, RAMPS, SURFACE } from "./looks";
import { STARS } from "./stars";

const every: Array<[string, number]> = [
  ...Object.entries(LOOKS).flatMap(
    ([d, l]) =>
      [
        [`${d} halo`, l.halo],
        ...(l.air === null ? [] : [[`${d} air`, l.air]]),
      ] as Array<[string, number]>,
  ),
  ...Object.entries(RAMPS).flatMap(([r, stops]) =>
    stops.map(([, c], i) => [`${r} ramp ${i}`, c] as [string, number]),
  ),
  ...Object.entries(SURFACE),
  ...Object.entries(LIGHTS),
  ...STARS.flatMap((s, i) =>
    Object.entries(s).map(
      ([k, c]) => [`star ${i} ${k}`, c] as [string, number],
    ),
  ),
];

describe("LOOKS", () => {
  it("names every design", () => {
    for (const design of DESIGNS)
      expect(LOOKS[design].name.length).toBeGreaterThan(0);
  });

  it("uses no colour that reads as a status", () => {
    expect(
      every.filter(([, c]) => Hues.statusLike(c)).map(([name]) => name),
    ).toEqual([]);
  });

  it("keeps each ramp in order", () => {
    for (const stops of Object.values(RAMPS))
      for (let i = 1; i < stops.length; i++)
        expect(stops[i]![0]).toBeGreaterThan(stops[i - 1]![0]);
  });
});
