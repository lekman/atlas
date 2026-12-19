// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { PlateBake, ROUGH_MEAN } from "./plate-bake";

const channel = (data: Uint8Array, c: number) =>
  Array.from({ length: data.length / 4 }, (_, i) => data[i * 4 + c]! / 255);
const mean = (values: number[]) =>
  values.reduce((a, b) => a + b, 0) / values.length;

describe("PlateBake", () => {
  const tile = PlateBake.run(128, 21);

  it("fills every texel, with seams on a minority of the tile", () => {
    const seam = channel(tile.detail, 0);
    expect(seam[0]).toBe(1);
    expect(mean(seam)).toBeGreaterThan(0.03);
    expect(mean(seam)).toBeLessThan(0.3);
    // Alpha of the surface is unused and every texel was written.
    expect(channel(tile.surface, 1).every((g) => g > 0)).toBe(true);
  });

  it("centres the roughness on the mean the shader reads it around", () => {
    expect(mean(channel(tile.surface, 0))).toBeCloseTo(ROUGH_MEAN + 0.03, 1);
  });

  it("bolts some plates and leaves most of the tile bare", () => {
    const bolts = channel(tile.detail, 3);
    expect(Math.max(...bolts)).toBeGreaterThan(0.5);
    expect(mean(bolts)).toBeLessThan(0.1);
  });

  it("sinks the seams below the plates", () => {
    const seam = channel(tile.detail, 0);
    const inSeam = [...tile.height].filter((_, i) => seam[i]! > 0.9);
    const onPlate = [...tile.height].filter((_, i) => seam[i]! < 0.1);
    expect(mean(inSeam)).toBeLessThan(mean(onPlate));
  });
});
