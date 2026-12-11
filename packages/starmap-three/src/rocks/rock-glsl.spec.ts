import { describe, expect, it } from "bun:test";

import { RockGlsl } from "./rock-glsl";

describe("RockGlsl", () => {
  it("hands every varying the vertex half declares to the fragment half", () => {
    const varyings = [...RockGlsl.VERTEX_PARS.matchAll(/varying \w+ (\w+);/g)];
    expect(varyings.length).toBeGreaterThan(4);
    for (const [line, name] of varyings) {
      expect(RockGlsl.FRAGMENT_PARS).toContain(line);
      expect(RockGlsl.VERTEX).toContain(`${name} =`);
    }
  });
});
