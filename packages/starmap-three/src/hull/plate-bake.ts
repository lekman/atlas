// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { Seeded } from "../random";
import { PlateFeatures } from "./plate-features";
import { type Plate, Plating } from "./plating";
import { TileNoise } from "./tile-noise";

/** The middle of the baked roughness channel, which the hull shader reads as an offset around it. */
export const ROUGH_MEAN = 0.38;

/** One baked tile: two RGBA images and the height they were shaded from, `size` texels square. */
export interface PlateTile {
  size: number;
  /** Red seam, green plate value, blue grime, alpha bolts. */
  detail: Uint8Array;
  /** Red roughness, green metalness change, blue edge wear, alpha unused. */
  surface: Uint8Array;
  /** Height in tile units, for the normal map. */
  height: Float32Array;
}

const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);

/**
 * Bakes the plate tier of Starfall's hull textures (MIT, e01.ai) on the CPU:
 * a tile of plates in a spread of sizes, seams between them, bolts on the
 * busy plates, grime that pools in the seams, a value and a finish for each
 * plate, and wear along the edges. The busy plates come in clusters from a
 * slow noise read at each plate's corner, so large plain plates stay quiet.
 */
export class PlateBake {
  /** One tile of `size` texels, the same for the same seed. */
  static run(size: number, seed: number): PlateTile {
    const tile: PlateTile = {
      size,
      detail: new Uint8Array(size * size * 4),
      surface: new Uint8Array(size * size * 4),
      height: new Float32Array(size * size),
    };
    const plates = Plating.layout(new Seeded(seed), {
      depth: 6,
      smallest: 1 / 24,
      snap: 1 / size,
    });
    for (const plate of plates) PlateBake.plate(tile, plate, seed);
    return tile;
  }

  /** Shades every texel of one plate. */
  static plate(tile: PlateTile, plate: Plate, seed: number): void {
    const { size } = tile;
    const texel = 1 / size;
    const busy = PlateFeatures.smooth(
      0.42,
      0.62,
      0.6 * TileNoise.fbm(plate.x0, plate.y0, 3, 2, seed + 50) + 0.4 * plate.id,
    );
    const value = TileNoise.hash(plate.id * 1e6, 1, seed);
    const finish = TileNoise.hash(plate.id * 1e6, 2, seed);
    const metal = TileNoise.hash(plate.id * 1e6, 3, seed);
    const level = (TileNoise.hash(plate.id * 1e6, 4, seed) - 0.5) * 0.002;
    const bolted = busy > 0.5 && TileNoise.hash(plate.id * 1e6, 5, seed) > 0.25;
    for (
      let y = Math.round(plate.y0 * size);
      y < Math.round(plate.y1 * size);
      y++
    )
      for (
        let x = Math.round(plate.x0 * size);
        x < Math.round(plate.x1 * size);
        x++
      ) {
        const u = (x + 0.5) * texel;
        const v = (y + 0.5) * texel;
        const at = {
          to: [u - plate.x0, plate.x1 - u, v - plate.y0, plate.y1 - v] as const,
          texel,
        };
        const seam = PlateFeatures.seam(plate, at);
        const bolt = bolted ? PlateFeatures.bolts(plate, at) : 0;
        const near = 1 - PlateFeatures.smooth(0, 0.02, PlateFeatures.edge(at));
        const soil = TileNoise.fbm(u, v, 8, 4, seed + 10);
        const grime = soil * (0.25 + 0.5 * busy) * 0.7 + near * 0.3;
        const dome =
          Math.sin(Math.PI * ((u - plate.x0) / (plate.x1 - plate.x0))) *
          Math.sin(Math.PI * ((v - plate.y0) / (plate.y1 - plate.y0)));
        const i = y * size + x;
        const { detail, surface } = tile;
        detail[i * 4] = byte(seam);
        detail[i * 4 + 1] = byte(0.5 + (value - 0.5) * (0.3 + 0.4 * busy));
        detail[i * 4 + 2] = byte(grime);
        detail[i * 4 + 3] = byte(bolt);
        const wear = near * TileNoise.fbm(u, v, 16, 3, seed + 20);
        surface[i * 4] = byte(
          ROUGH_MEAN + (finish - 0.5) * 0.34 + grime * 0.08,
        );
        surface[i * 4 + 1] = byte(0.5 + (metal - 0.5) * 0.5);
        surface[i * 4 + 2] = byte(wear);
        surface[i * 4 + 3] = 0;
        tile.height[i] = level + dome * 0.0012 - seam * 0.006 + bolt * 0.0025;
      }
  }
}
