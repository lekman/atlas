import { describe, expect, it } from "bun:test";

import { MoteGlsl } from "./mote-glsl";

describe("MoteGlsl", () => {
  it("wraps each mote around the camera in the vertex shader", () => {
    expect(MoteGlsl.VERTEX).toContain("mod(position * cell - cameraPosition");
  });

  it("moves no mote on a clock, so motes move only with the camera", () => {
    expect(MoteGlsl.VERTEX).not.toMatch(/uTime|time/);
    expect(MoteGlsl.FRAGMENT).not.toMatch(/uTime|time/);
  });
});
