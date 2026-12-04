import { describe, expect, it } from "bun:test";

import { Group, Mesh, ShaderLib, Texture } from "three";

import { SkyLight } from "../sky-light";
import { HullMaterial } from "./hull-material";

const standard = () => ({
  vertexShader: ShaderLib.standard.vertexShader,
  fragmentShader: ShaderLib.standard.fragmentShader,
});

describe("HullMaterial", () => {
  it("finds every step it changes in this three.js's standard shader", () => {
    const shader = standard();
    expect(HullMaterial.patch(shader)).toEqual([]);
    expect(shader.fragmentShader).toContain("sfFinish(sfSurface(");
    expect(shader.fragmentShader).toContain(
      "totalEmissiveRadiance += sfEmissive",
    );
    expect(shader.vertexShader).toContain("vSfLocal = transformed");
  });

  it("pulls the sky's light toward grey, as every other lit part does", () => {
    const shader = standard();
    HullMaterial.patch(shader);
    expect(shader.fragmentShader).toContain("iblIrradiance = mix(");
  });

  it("reports a step this three.js no longer has, and then applies none, so the shader still compiles", () => {
    const shader = {
      vertexShader: "#include <common>\n",
      fragmentShader: "#include <common>\n#include <map_fragment>\n",
    };
    const missing = HullMaterial.patch(shader);
    expect(missing).toContain("#include <begin_vertex>");
    expect(missing).not.toContain("#include <map_fragment>");
    expect(shader.vertexShader).toBe("#include <common>\n");
    expect(shader.fragmentShader).not.toContain("sfFinish");
  });

  it("is one shared material that keeps its own shader when the sky lights it", () => {
    const material = HullMaterial.shared();
    expect(HullMaterial.shared()).toBe(material);
    expect(material.userData.shared).toBe(true);
    const own = material.onBeforeCompile;
    const group = new Group().add(new Mesh(undefined, material));
    const sky = new Texture();
    SkyLight.light(group, sky);
    expect(material.envMap).toBe(sky);
    expect(material.onBeforeCompile).toBe(own);
  });
});
