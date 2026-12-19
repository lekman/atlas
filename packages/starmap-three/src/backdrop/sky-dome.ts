// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  BackSide,
  type CubeTexture,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
} from "three";

import { NebulaPalette } from "./nebula-palette";
import type { SkyFrame } from "./sky-frame";
import { SkyGlsl } from "./sky-glsl";

/**
 * The sky drawn each frame: a sphere just outside the stars, drawn first
 * and writing no depth, so everything else draws over it. It stays hidden
 * until a baked cube is handed in. Adapted from Starfall's runtime sky
 * sphere (MIT, e01.ai).
 */
export class SkyDome {
  /** The sphere, which the backdrop's rig keeps on the camera. */
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;

  constructor(frame: SkyFrame) {
    const tone = NebulaPalette.TONE;
    const filament = NebulaPalette.unit("brown");
    const material = new ShaderMaterial({
      uniforms: {
        uSky: { value: null },
        uSeed: { value: frame.seed },
        uDetail: { value: 0 },
        uFilament: { value: new Vector3(...filament) },
        uSaturation: { value: tone.saturation },
        uTone: {
          value: new Vector4(
            tone.pivot,
            tone.contrast,
            tone.gain,
            tone.ceiling,
          ),
        },
      },
      vertexShader: SkyGlsl.VERTEX,
      fragmentShader: SkyGlsl.FRAGMENT,
      side: BackSide,
      depthWrite: false,
      depthTest: true,
    });
    this.mesh = new Mesh(new SphereGeometry(1.02, 64, 40), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10_000;
    this.mesh.visible = false;
  }

  /** Draws the sky from a baked cube. */
  show(cube: CubeTexture): void {
    this.mesh.material.uniforms.uSky!.value = cube;
    this.mesh.visible = true;
  }

  /** How many octaves of fine filament detail to add; 0 adds none. */
  setDetail(octaves: number): void {
    this.mesh.material.uniforms.uDetail!.value = octaves;
  }
}
