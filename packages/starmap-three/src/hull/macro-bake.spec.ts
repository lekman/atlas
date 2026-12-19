// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { MacroBake } from "./macro-bake";

const channel = (data: Uint8Array, c: number) =>
  Array.from({ length: data.length / 4 }, (_, i) => data[i * 4 + c]! / 255);
const mean = (values: number[]) =>
  values.reduce((a, b) => a + b, 0) / values.length;

describe("MacroBake", () => {
  const tile = MacroBake.run(64, 11);

  it("cuts trenches along the tile's border and between blocks, on a minority of the tile", () => {
    const trench = channel(tile.macro, 0);
    expect(trench[0]).toBe(1);
    expect(mean(trench)).toBeGreaterThan(0.05);
    expect(mean(trench)).toBeLessThan(0.4);
  });

  it("shades the trenches darker than the blocks and lifts a lip beside them", () => {
    const trench = channel(tile.macro, 0);
    const lip = channel(tile.macro, 2);
    const shade = channel(tile.macro, 3);
    const inTrench = shade.filter((_, i) => trench[i]! > 0.9);
    const onBlock = shade.filter((_, i) => trench[i]! < 0.1);
    expect(mean(inTrench)).toBeLessThan(mean(onBlock));
    expect(Math.max(...lip)).toBeGreaterThan(0.5);
  });

  it("bakes the same tile for the same seed", () => {
    expect(MacroBake.run(32, 4).macro).toEqual(MacroBake.run(32, 4).macro);
  });
});
