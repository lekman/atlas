import { describe, expect, it } from "bun:test";

import { DETAIL_LEVELS } from "@atlas/starmap";

import { BackdropTiers } from "./tiers";

describe("BackdropTiers", () => {
  it("picks the tier named like each of the map's detail settings", () => {
    for (const name of ["low", "medium", "high"] as const)
      expect(BackdropTiers.for(DETAIL_LEVELS[name])).toBe(
        BackdropTiers.TABLE[name],
      );
  });

  it("keeps Low at today's cost: 4,000 stars, no motes, no fine detail", () => {
    expect(BackdropTiers.TABLE.low).toMatchObject({
      stars: 4000,
      motes: 0,
      detail: 0,
    });
  });

  it("raises stars, motes and cube size from Low to Medium to High", () => {
    const { low, medium, high } = BackdropTiers.TABLE;
    for (const key of ["stars", "motes", "cube", "detail"] as const) {
      expect(medium[key]).toBeGreaterThan(low[key]);
      expect(high[key]).toBeGreaterThan(medium[key]);
    }
    expect(BackdropTiers.MOST).toEqual({
      stars: high.stars,
      motes: high.motes,
    });
  });
});
