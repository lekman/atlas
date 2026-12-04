import { describe, expect, it } from "bun:test";

import { SKETCH_METRES, SketchHull } from "./sketch-hull";

describe("SketchHull", () => {
  it("is the first sketch's ship in metres, about 108 from nose to bell", () => {
    const geometry = SketchHull.geometry();
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.max.z - box.min.z).toBeCloseTo(2.925 * SKETCH_METRES, 0);
    expect(box.max.z - box.min.z).toBeCloseTo(108, 0);
  });

  it("gives every vertex no window or drive and full cavity light", () => {
    const geometry = SketchHull.geometry();
    expect(
      [...geometry.getAttribute("aMask").array].every((v) => v === 0),
    ).toBe(true);
    expect([...geometry.getAttribute("aAO").array].every((v) => v === 1)).toBe(
      true,
    );
  });
});
