// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import { CubeTexture } from "three";

import { Seeded } from "../random";
import { NebulaPalette } from "./nebula-palette";
import { SkyDome } from "./sky-dome";
import { SkyFrames } from "./sky-frame";

describe("SkyDome", () => {
  it("stays hidden until a baked cube is handed in, then draws it first", () => {
    const dome = new SkyDome(SkyFrames.make(new Seeded(1)));
    expect(dome.mesh.visible).toBe(false);
    const cube = new CubeTexture();
    dome.show(cube);
    expect(dome.mesh.visible).toBe(true);
    expect(dome.mesh.material.uniforms.uSky!.value).toBe(cube);
    expect(dome.mesh.renderOrder).toBeLessThan(0);
    expect(dome.mesh.material.depthWrite).toBe(false);
  });

  it("shapes the light with the palette's tone and takes the tier's detail", () => {
    const dome = new SkyDome(SkyFrames.make(new Seeded(1)));
    dome.setDetail(3);
    const { uDetail, uTone } = dome.mesh.material.uniforms;
    expect(uDetail!.value).toBe(3);
    expect(uTone!.value.w).toBe(NebulaPalette.TONE.ceiling);
  });
});
