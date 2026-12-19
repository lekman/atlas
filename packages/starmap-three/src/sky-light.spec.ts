// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Texture,
} from "three";

import { ColourMath, type Triple } from "./backdrop/colour-math";
import { NebulaPalette, type Stratum } from "./backdrop/nebula-palette";
import { Colours } from "./colours";
import { SKY_LIGHT, SkyLight } from "./sky-light";

/** The status colours that carry a hue, and the outside events' violet. */
const HUES = [
  "#5dffa0",
  "#59c8ff",
  "#ffb340",
  "#ff4f64",
  `#${Colours.OUTSIDE.toString(16)}`,
];
/**
 * Today's ship hull. Its dark engine bell and pods are left out: at a
 * quarter of the hull's brightness their tint does not read as a hue.
 */
const HULLS = ["#9299a6"];

/** A surface of `css` lit only by the sky's `stratum`, pulled toward grey as the shader pulls it. */
const litBy = (css: string, stratum: Stratum): Triple => {
  const light = NebulaPalette.linear(stratum);
  const luma = ColourMath.luminance(light);
  const surface = ColourMath.fromHex(css);
  return surface.map(
    (c, i) => c * (luma + (light[i]! - luma) * SKY_LIGHT.saturation),
  ) as never;
};

describe("SkyLight", () => {
  it("lights the standard materials under a group from the sky, and leaves the others", () => {
    const hull = new MeshStandardMaterial();
    const glow = new MeshBasicMaterial();
    const group = new Group().add(
      new Mesh(undefined, hull),
      new Mesh(undefined, glow),
    );
    const sky = new Texture();
    const version = hull.version;
    SkyLight.light(group, sky);
    expect(hull.envMap).toBe(sky);
    expect(hull.envMapIntensity).toBe(SKY_LIGHT.intensity);
    expect(hull.version).toBeGreaterThan(version);
    expect(glow.envMap).toBeNull();
    SkyLight.light(group, null);
    expect(hull.envMap).toBeNull();
  });

  it("pulls the sky's light toward grey after the step that adds it", () => {
    const shader = { fragmentShader: "a\n#include <lights_fragment_maps>\nb" };
    SkyLight.pull(shader);
    expect(shader.fragmentShader).toContain("iblIrradiance = mix(");
    expect(shader.fragmentShader).toContain("radiance = mix(");
    expect(
      shader.fragmentShader.indexOf("<lights_fragment_maps>"),
    ).toBeLessThan(shader.fragmentShader.indexOf("iblIrradiance"));
  });

  it("never lights a hull into a status hue family or the outside events' violet", () => {
    for (const css of HULLS)
      for (const stratum of Object.keys(NebulaPalette.STRATA) as Stratum[]) {
        const seen = ColourMath.hsv(litBy(css, stratum));
        const near = HUES.filter(
          (status) =>
            ColourMath.hueDistance(
              seen.hue,
              ColourMath.hsv(ColourMath.fromHex(status)).hue,
            ) < 15,
        );
        expect({
          css,
          stratum,
          clash: seen.saturation >= 0.25 ? near : [],
        }).toEqual({
          css,
          stratum,
          clash: [],
        });
      }
  });
});
