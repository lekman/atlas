// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Packets } from "./packets";

describe("Packets", () => {
  it("rides in trains of packets close together, spread along the beam", () => {
    const seeds = Array.from(
      Packets.make().geometry.getAttribute("aSeed").array,
    ).filter((_, i) => i % 2 === 0);
    expect(seeds).toHaveLength(16);
    expect(seeds[1]! - seeds[0]!).toBeCloseTo(0.014, 6);
    expect(seeds[4]! - seeds[0]!).toBeCloseTo(0.25, 6);
  });

  it("crosses a short beam in a few seconds, and a long one more slowly but not for minutes", () => {
    expect(1 / Packets.speed(20)).toBeCloseTo(1 / 0.3, 6);
    expect(1 / Packets.speed(1200)).toBeCloseTo(10, 6);
    expect(1 / Packets.speed(100000)).toBe(40);
  });
});
