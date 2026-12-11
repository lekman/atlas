import { describe, expect, it } from "bun:test";

import { ShaderLib } from "three";

import { RockMaterial } from "./rock-material";

describe("RockMaterial", () => {
  it("finds every step it changes in this three.js's standard shader", () => {
    const { vertexShader, fragmentShader } = ShaderLib.standard;
    const shader = { vertexShader, fragmentShader };
    expect(RockMaterial.patch(shader)).toEqual([]);
    expect(shader.vertexShader).toContain("vRkAt = position");
    expect(shader.fragmentShader).toContain("rkStone(rkP)");
  });

  it("adds nothing when a step is missing, so the shader still compiles", () => {
    const shader = { vertexShader: "#include <common>", fragmentShader: "" };
    expect(RockMaterial.patch(shader)).toContain("#include <map_fragment>");
    expect(shader.vertexShader).toBe("#include <common>");
  });

  it("is one shared material", () => {
    expect(RockMaterial.shared()).toBe(RockMaterial.shared());
    expect(RockMaterial.shared().userData.shared).toBe(true);
  });
});
