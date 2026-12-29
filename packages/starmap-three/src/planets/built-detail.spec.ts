import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";
import {
  type BufferGeometry,
  type Mesh,
  type MeshStandardMaterial,
  ShaderLib,
} from "three";

import { Disposal } from "../disposal";
import { RockMaterial } from "../rocks/rock-material";
import { BuiltDetail } from "./built-detail";

const triangles = (mesh: Mesh) => {
  const geometry = mesh.geometry as BufferGeometry;
  return (geometry.index?.count ?? geometry.getAttribute("position").count) / 3;
};
const finite = (mesh: Mesh) =>
  Array.from(
    mesh.geometry.getAttribute("position").array as ArrayLike<number>,
  ).every(Number.isFinite);

describe("BuiltDetail", () => {
  it("girds a habitat with ribs and rails as one mesh, within 2,000 triangles, just outside its band", () => {
    const girders = BuiltDetail.girders(9.2, 4.2, PLANET_COLOURS);
    expect(finite(girders)).toBe(true);
    expect(triangles(girders)).toBeGreaterThan(300);
    expect(triangles(girders)).toBeLessThanOrEqual(2000);
    girders.geometry.computeBoundingSphere();
    expect(girders.geometry.boundingSphere?.radius).toBeGreaterThan(
      9.2 * 1.035,
    );
    expect(girders.geometry.boundingSphere?.radius).toBeLessThan(9.2 * 1.12);
  });

  it("braces a station's wheel as one mesh, within 1,500 triangles, inside the wheel but for its mast", () => {
    const bracing = BuiltDetail.bracing(10, PLANET_COLOURS);
    expect(finite(bracing)).toBe(true);
    expect(triangles(bracing)).toBeGreaterThan(200);
    expect(triangles(bracing)).toBeLessThanOrEqual(1500);
    bracing.geometry.computeBoundingBox();
    expect(bracing.geometry.boundingBox?.max.x).toBeLessThanOrEqual(8.3);
    expect(bracing.geometry.boundingBox?.max.y).toBeCloseTo(16, 6);
  });

  it("makes the station's rock an asteroid in the asteroids' stone, the same for the same seed", () => {
    const [a, b, other] = [
      BuiltDetail.rock(3, PLANET_COLOURS),
      BuiltDetail.rock(3, PLANET_COLOURS),
      BuiltDetail.rock(4, PLANET_COLOURS),
    ];
    const stone = a.material as MeshStandardMaterial;
    const target = { ...ShaderLib.standard };
    stone.onBeforeCompile(target as never, null as never);
    expect(target.fragmentShader).toContain("vRkAt");
    expect(target.fragmentShader).toContain("diffuseColor.rgb *= vec3(1.000,");
    expect(target.fragmentShader).toContain("iblIrradiance = mix(");
    expect(triangles(a)).toBe(1280);
    expect(finite(a)).toBe(true);
    const at = (mesh: Mesh) =>
      Array.from(mesh.geometry.getAttribute("position").array);
    expect(at(b)).toEqual(at(a));
    expect(at(other)).not.toEqual(at(a));
  });

  it("keeps the rock's stone its own, so lighting a world from the sky leaves the belts alone", () => {
    const rock = BuiltDetail.rock(3, PLANET_COLOURS);
    expect(rock.material).not.toBe(RockMaterial.shared());
    const freed: string[] = [];
    rock.geometry.addEventListener("dispose", () => freed.push("geometry"));
    (rock.material as MeshStandardMaterial).addEventListener("dispose", () =>
      freed.push("stone"),
    );
    RockMaterial.shared().addEventListener("dispose", () =>
      freed.push("shared"),
    );
    Disposal.free(rock);
    expect(freed.sort()).toEqual(["geometry", "stone"]);
  });
});
