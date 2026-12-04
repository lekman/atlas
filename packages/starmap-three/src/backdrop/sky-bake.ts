import {
  BackSide,
  CubeCamera,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  PMREMGenerator,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLCubeRenderTarget,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

import { NebulaPalette, type Stratum } from "./nebula-palette";
import { SkyBakeGlsl } from "./sky-bake-glsl";
import type { Direction, SkyFrame } from "./sky-frame";
import { SkyGlsl } from "./sky-glsl";

/** A baked sky: the cube the runtime sky samples, and the environment map made from it. */
export interface BakedSky {
  /** The cube's face width in pixels. */
  size: number;
  /** Linear radiance in red, green and blue, and cloud density in alpha. */
  cube: WebGLCubeRenderTarget;
  /** The cube run through PMREM, for lighting from the sky. */
  environment: WebGLRenderTarget;
  /** Frees both on the GPU. */
  dispose(): void;
}

const vector = (d: Direction) => new Vector3(d[0], d[1], d[2]);
const hue = (stratum: Stratum) => vector(NebulaPalette.unit(stratum));

/**
 * Bakes the nebula once. Adapted from Starfall's backdrop (MIT, e01.ai):
 * a sphere with the expensive sky shader is drawn from the centre into a
 * half-float cube, then `PMREMGenerator` turns the cube into an
 * environment map. The bake writes the sky unshaped, so the environment
 * map carries the sky's full light for when planets and ships use it.
 */
export class SkyBake {
  /** The bake shader's uniforms: the frame's seed and directions, and the palette's hues. */
  static uniforms(frame: SkyFrame) {
    return {
      uSeed: { value: frame.seed },
      uUp: { value: vector(frame.up) },
      uWarm: { value: vector(frame.warm) },
      uGalaxyNormal: { value: vector(frame.galactic.normal) },
      uCoreA: { value: vector(frame.cores[0]) },
      uCoreB: { value: vector(frame.cores[1]) },
      uTeal: { value: hue("teal") },
      uBrown: { value: hue("brown") },
      uIndigo: { value: hue("indigo") },
    };
  }

  /**
   * Runs `draw`, then puts back the renderer's target, cube face, mip level
   * and XR switch, even when `draw` throws. `CubeCamera.update` restores
   * them only when every face draws, so a throw would leave the frame's
   * composer bound to a cube the bake then frees.
   */
  static keepingTarget(renderer: WebGLRenderer, draw: () => void): void {
    const target = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const level = renderer.getActiveMipmapLevel();
    const xr = renderer.xr.enabled;
    try {
      draw();
    } finally {
      renderer.setRenderTarget(target, face, level);
      renderer.xr.enabled = xr;
    }
  }

  /** Bakes the sky for `frame` into a cube `size` pixels a face, on `renderer`. On failure it frees what it made, then throws. */
  static run(renderer: WebGLRenderer, size: number, frame: SkyFrame): BakedSky {
    const cube = new WebGLCubeRenderTarget(size, {
      type: HalfFloatType,
      format: RGBAFormat,
      generateMipmaps: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      colorSpace: LinearSRGBColorSpace,
      depthBuffer: false,
    });
    const material = new ShaderMaterial({
      uniforms: SkyBake.uniforms(frame),
      vertexShader: SkyGlsl.VERTEX,
      fragmentShader: SkyBakeGlsl.FRAGMENT,
      side: BackSide,
      depthTest: false,
      depthWrite: false,
    });
    const geometry = new SphereGeometry(10, 48, 32);
    const sphere = new Mesh(geometry, material);
    sphere.frustumCulled = false;
    let environment: WebGLRenderTarget;
    try {
      SkyBake.keepingTarget(renderer, () =>
        new CubeCamera(1, 100, cube).update(renderer, new Scene().add(sphere)),
      );
      const pmrem = new PMREMGenerator(renderer);
      try {
        environment = pmrem.fromCubemap(cube.texture);
      } finally {
        pmrem.dispose();
      }
    } catch (error) {
      cube.dispose();
      throw error;
    } finally {
      geometry.dispose();
      material.dispose();
    }
    return {
      size,
      cube,
      environment,
      dispose: () => {
        cube.dispose();
        environment.dispose();
      },
    };
  }
}
