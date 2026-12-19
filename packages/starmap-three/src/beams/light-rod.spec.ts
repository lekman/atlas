// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Vector3 } from "three";

import { LightRod } from "./light-rod";

describe("LightRod", () => {
  it("runs from one end to the other, widening with the distance from the camera", () => {
    const rod = LightRod.make();
    LightRod.place(rod, new Vector3(1, 2, 3), new Vector3(1, 2, 13), 0.004);
    const { uniforms } = rod.material;
    expect(uniforms.uFrom!.value).toEqual(new Vector3(1, 2, 3));
    expect(uniforms.uTo!.value).toEqual(new Vector3(1, 2, 13));
    expect(uniforms.uLength!.value).toBe(10);
    expect(uniforms.uSpread!.value).toBe(0.004);
    expect(rod.frustumCulled).toBe(false);
  });
});
