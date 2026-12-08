import { describe, expect, it } from "bun:test";
import { PerspectiveCamera, Scene } from "three";

import { WebGlPipeline } from "./pipeline";

describe("WebGlPipeline", () => {
  it("needs a real WebGL canvas, which only a browser has", () => {
    const canvas = {
      getContext: () => null,
      addEventListener: () => undefined,
    } as unknown as HTMLCanvasElement;
    expect(
      () => new WebGlPipeline(canvas, new Scene(), new PerspectiveCamera()),
    ).toThrow();
  });
});
