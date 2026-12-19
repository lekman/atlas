// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { RingTexture } from "./ring-texture";

describe("RingTexture", () => {
  it("is clear at the centre and bright on the ring, and shared", () => {
    const { data, width } = RingTexture.texture.image as {
      data: Uint8Array;
      width: number;
    };
    const alphaAt = (i: number, j: number) => data[(j * width + i) * 4 + 3]!;
    expect(alphaAt(64, 64)).toBe(0);
    expect(alphaAt(64 + 58, 64)).toBeGreaterThan(200);
    expect(RingTexture.texture.userData.shared).toBe(true);
  });
});
