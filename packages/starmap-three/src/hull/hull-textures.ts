import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
} from "three";

import { MacroBake } from "./macro-bake";
import { NormalBake } from "./normal-bake";
import { PlateBake } from "./plate-bake";

/** The hull's textures and the metres one tile of each covers. */
export interface HullTextureSet {
  /** Red seam, green plate value, blue grime, alpha bolts. */
  detail: DataTexture;
  /** The plates' tangent-space normal. */
  normal: DataTexture;
  /** Red roughness, green metalness change, blue edge wear. */
  surface: DataTexture;
  /** Red trench, green block value, blue machined lip, alpha cavity shading. */
  macro: DataTexture;
  /** The blocks' tangent-space normal. */
  macroNormal: DataTexture;
  /** Metres one plate tile covers; the fine tier repeats at 0.16 of it, as Starfall's does. */
  tile: number;
  /** Metres one macro tile covers. */
  macroTile: number;
}

/** Texels across each tile, and the seeds, fixed so every ship and screenshot agrees. */
const BAKE = { plate: 256, macro: 128, seed: 20_261_204 } as const;

/** A shared, tiling, mipmapped texture of linear data. */
const texture = (data: Uint8Array, size: number): DataTexture => {
  const made = new DataTexture(data, size, size);
  made.wrapS = made.wrapT = RepeatWrapping;
  made.magFilter = LinearFilter;
  made.minFilter = LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.anisotropy = 4;
  made.userData.shared = true;
  made.needsUpdate = true;
  return made;
};

let baked: HullTextureSet | null = null;

/**
 * The hull's textures, baked on the CPU once and shared by every ship.
 * Adapted from Starfall's procedural hull textures (MIT, e01.ai), which bake
 * on the GPU at up to 2048 texels: Atlas ships are seen at a few hundred
 * pixels at most, so 256 texels to a 6-metre plate tile and 128 to a
 * 48-metre macro tile are enough, and the bake needs no renderer.
 */
export class HullTextures {
  /** The shared set, baked on first use. */
  static get(): HullTextureSet {
    if (baked) return baked;
    const plate = PlateBake.run(BAKE.plate, BAKE.seed);
    const macro = MacroBake.run(BAKE.macro, BAKE.seed + 1);
    baked = {
      detail: texture(plate.detail, BAKE.plate),
      normal: texture(NormalBake.run(plate.height, BAKE.plate), BAKE.plate),
      surface: texture(plate.surface, BAKE.plate),
      macro: texture(macro.macro, BAKE.macro),
      macroNormal: texture(
        NormalBake.run(macro.height, BAKE.macro),
        BAKE.macro,
      ),
      tile: 6,
      macroTile: 48,
    };
    return baked;
  }
}
