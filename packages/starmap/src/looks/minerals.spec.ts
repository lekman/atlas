// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Hues } from "./hues";
import { MINERAL_LOOKS, MINERALS, Minerals } from "./minerals";

describe("Minerals", () => {
  it("has no colour that reads as a status", () => {
    for (const mineral of MINERALS) {
      const { colour, glint } = MINERAL_LOOKS[mineral];
      expect([mineral, Hues.statusLike(colour)]).toEqual([mineral, null]);
      expect([mineral, Hues.statusLike(glint)]).toEqual([mineral, null]);
    }
  });

  it("gives a rock the same mineral every time, and every mineral to some rock", () => {
    const found = Array.from({ length: 200 }, (_, i) => Minerals.of(`t${i}`));
    expect(Minerals.of("t7")).toBe(found[7]!);
    expect([...new Set(found)].sort()).toEqual([...MINERALS].sort());
  });
});
