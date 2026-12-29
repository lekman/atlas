import type { PlanetColours } from "@atlas/starmap";
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { RockMaterial } from "../rocks/rock-material";
import { RockShape } from "../rocks/rock-shape";
import { SkyLight } from "../sky-light";
import { Textures } from "./textures";

/** How many ribs gird a ring habitat, and how many struts brace a station's wheel. */
const COUNT = { ribs: 28, struts: 8 } as const;

/** The standard-material step that follows the rock's own colour, where the tint goes. */
const TINT_STEP = "#include <color_fragment>";

/** Merges `parts` into one geometry, so the detail costs one draw call, and frees the parts. */
const merged = (parts: BufferGeometry[]): BufferGeometry => {
  const whole = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
};

/**
 * The structure the two built worlds show close up, each as one mesh:
 * the ribs and rails that gird a ring habitat, the bracing, inner ring and
 * mast of a belt station, and the station's rock, which is an asteroid
 * like those it sits among (`RockShape`, and `RockMaterial`'s shader) and
 * no longer a faceted ball.
 */
export class BuiltDetail {
  /** Ribs across the outside of a habitat's band of radius `r` and width `wide`, and a rail round each rim. */
  static girders(r: number, wide: number, colours: PlanetColours): Mesh {
    const parts: BufferGeometry[] = [];
    for (let i = 0; i < COUNT.ribs; i++) {
      const turn = (i / COUNT.ribs) * Math.PI * 2;
      const rib = new BoxGeometry(r * 0.03, wide * 1.12, r * 0.022);
      rib.translate(0, 0, r * 1.046).rotateY(turn);
      parts.push(rib);
    }
    for (const side of [-1, 1]) {
      const rail = new TorusGeometry(r * 1.04, r * 0.012, 5, 64);
      rail.rotateX(Math.PI / 2).translate(0, side * wide * 0.55, 0);
      parts.push(rail);
    }
    return new Mesh(merged(parts), Textures.dark(colours));
  }

  /** A station's bracing for a wheel of `radius`: an inner ring, struts from it to the wheel, and a mast. */
  static bracing(radius: number, colours: PlanetColours): Mesh {
    const inner = new TorusGeometry(radius * 0.46, radius * 0.03, 8, 48);
    const parts: BufferGeometry[] = [inner.rotateX(Math.PI / 2)];
    for (let i = 0; i < COUNT.struts; i++) {
      const turn = ((i + 0.5) / COUNT.struts) * Math.PI * 2;
      const strut = new CylinderGeometry(
        radius * 0.012,
        radius * 0.012,
        radius * 0.36,
        5,
      );
      strut
        .rotateZ(Math.PI / 2)
        .translate(radius * 0.64, 0, 0)
        .rotateY(turn);
      parts.push(strut);
    }
    const mast = new CylinderGeometry(radius * 0.012, radius * 0.02, radius, 6);
    parts.push(mast.translate(0, radius * 1.1, 0));
    return new Mesh(merged(parts), Textures.dark(colours));
  }

  /**
   * The station's rock: an asteroid for `seed`, in the asteroids' stone,
   * warmed toward the galaxy's station-rock colour so it reads as the
   * station's own. The material is its own, not the one every asteroid
   * shares: a world is lit from the sky and the belts are not, and a shared
   * one would light both.
   */
  static rock(seed: number, colours: PlanetColours): Mesh {
    const stone = new MeshStandardMaterial({
      roughness: 0.96,
      dithering: true,
    });
    const warm = new Color(colours.surface.stationRock);
    warm.multiplyScalar(1 / Math.max(warm.r, warm.g, warm.b));
    const tint = `diffuseColor.rgb *= vec3(${warm.toArray().map((v) => v.toFixed(3))});`;
    stone.onBeforeCompile = (shader) => {
      if (RockMaterial.patch(shader).length) return;
      shader.fragmentShader = shader.fragmentShader.replace(
        TINT_STEP,
        `${tint}\n${TINT_STEP}`,
      );
      SkyLight.pull(shader);
    };
    stone.customProgramCacheKey = () =>
      `atlas-rock-world-1-${warm.getHexString()}`;
    stone.userData = { ownShader: true };
    return new Mesh(RockShape.geometry(seed, 7), stone);
  }
}
