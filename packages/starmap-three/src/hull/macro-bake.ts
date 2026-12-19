// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { Seeded } from "../random";
import { PlateFeatures } from "./plate-features";
import { Plating } from "./plating";
import { TileNoise } from "./tile-noise";

/** One baked macro tile, `size` texels square. */
export interface MacroTile {
  size: number;
  /** Red trench, green block value, blue machined lip, alpha cavity shading. */
  macro: Uint8Array;
  /** Height in tile units, for the macro normal map. */
  height: Float32Array;
}

/** A trench's half-width by the level of the cut, and the lip's width inside it, in tile units. */
const TRENCH = { wide: 0.02, narrow: 0.011, lip: 0.012 } as const;

const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);

/**
 * Bakes the macro tier of Starfall's hull textures (MIT, e01.ai) on the CPU:
 * armour blocks a few times larger than a plate, service trenches between
 * them, a machined lip just inside each trench that catches the light, and
 * shading that pools in the trenches. It is the tier that still shapes a
 * hull once the plating is too small to see.
 */
export class MacroBake {
  /** One macro tile of `size` texels, the same for the same seed. */
  static run(size: number, seed: number): MacroTile {
    const tile: MacroTile = {
      size,
      macro: new Uint8Array(size * size * 4),
      height: new Float32Array(size * size),
    };
    const texel = 1 / size;
    const blocks = Plating.layout(new Seeded(seed), {
      depth: 4,
      smallest: 1 / 7,
      snap: 1 / size,
    });
    for (const block of blocks) {
      const value = TileNoise.hash(block.id * 1e6, 1, seed);
      const level = (TileNoise.hash(block.id * 1e6, 2, seed) - 0.5) * 0.008;
      for (
        let y = Math.round(block.y0 * size);
        y < Math.round(block.y1 * size);
        y++
      )
        for (
          let x = Math.round(block.x0 * size);
          x < Math.round(block.x1 * size);
          x++
        ) {
          const u = (x + 0.5) * texel;
          const v = (y + 0.5) * texel;
          const to = [u - block.x0, block.x1 - u, v - block.y0, block.y1 - v];
          let trench = 0;
          let lip = 0;
          let gap = 1;
          to.forEach((d, i) => {
            const half = block.edges[i]! <= 1 ? TRENCH.wide : TRENCH.narrow;
            const width = Math.max(half, texel * 1.4);
            trench = Math.max(
              trench,
              1 - PlateFeatures.smooth(width, width + texel, d),
            );
            const inside = PlateFeatures.smooth(width, width + texel, d);
            const lipEnd = width + texel + Math.max(TRENCH.lip, texel * 2);
            const fade = 1 - PlateFeatures.smooth(lipEnd - texel, lipEnd, d);
            lip = Math.max(lip, inside * fade);
            gap = Math.min(gap, d - width);
          });
          const shade = 0.5 + 0.5 * PlateFeatures.smooth(0, 0.08, gap);
          const i = y * size + x;
          const drift = TileNoise.fbm(u, v, 4, 3, seed + 30) - 0.5;
          tile.macro.set(
            [trench, value + drift * 0.2, lip, trench > 0.5 ? 0.35 : shade].map(
              byte,
            ),
            i * 4,
          );
          tile.height[i] = level - trench * 0.012 + lip * 0.0015;
        }
    }
    return tile;
  }
}
