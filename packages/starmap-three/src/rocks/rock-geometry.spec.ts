// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { RockGeometry } from "./rock-geometry";

describe("RockGeometry", () => {
  it("marks which corners are ore and which are stone", () => {
    for (const form of ["metal", "crystal"] as const) {
      const rock = RockGeometry.build(form, 2, 2);
      const ore = Array.from(rock.getAttribute("aOre").array);
      expect(ore).toHaveLength(rock.attributes.position!.count);
      expect(new Set(ore)).toEqual(new Set([0, 1]));
      expect(rock.attributes.normal!.count).toBe(ore.length);
    }
  });
});
