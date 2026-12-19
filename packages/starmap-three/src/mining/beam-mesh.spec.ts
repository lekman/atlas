// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Vector3 } from "three";

import { BeamMesh } from "./beam-mesh";

describe("BeamMesh", () => {
  it("runs from one point to the other, as thick as asked", () => {
    const rod = BeamMesh.make();
    const from = new Vector3(1, 2, 3);
    const to = new Vector3(1, 8, 11);
    BeamMesh.place(rod, from, to, 0.2);
    rod.updateMatrix();
    const end = (y: number) => new Vector3(0, y, 0).applyMatrix4(rod.matrix);
    expect(end(-0.5).distanceTo(from)).toBeCloseTo(0);
    expect(end(0.5).distanceTo(to)).toBeCloseTo(0);
    expect(rod.scale.x).toBe(0.2);
    expect(rod.material.uniforms.uLength!.value).toBeCloseTo(10);
  });
});
