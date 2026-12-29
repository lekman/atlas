import { describe, expect, it } from "bun:test";

import { FINISH } from "../hull-kit";
import { FittingMesh } from "./fitting-mesh";
import { Points } from "./points";

describe("FittingMesh", () => {
  it("writes a triangle as three vertices and a quad as two triangles, with a flat normal", () => {
    const mesh = new FittingMesh();
    mesh
      .tri([0, 0, 0], [1, 0, 0], [0, 1, 0])
      .quad([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]);
    const geometry = mesh.build();
    expect(geometry.getAttribute("position").count).toBe(9);
    const normal = geometry.getAttribute("normal");
    for (let i = 0; i < 9; i++) expect(normal.getZ(i)).toBeCloseTo(1, 3);
  });

  it("packs the finish and the cavity light in bytes, as the hull shader reads them", () => {
    const mesh = new FittingMesh();
    mesh.paint("lamp", 0.5).tri([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    const geometry = mesh.build();
    const mask = geometry.getAttribute("aMask");
    expect(mask.array).toBeInstanceOf(Int8Array);
    expect(mask.normalized).toBe(true);
    expect(mask.getY(0)).toBeCloseTo(FINISH.lamp[1], 2);
    expect(geometry.getAttribute("aAO").getX(0)).toBeCloseTo(0.5, 2);
    expect(geometry.getAttribute("normal").array).toBeInstanceOf(Int16Array);
  });

  it("gives each vertex the way down to the plane it hides under, and none to one already under it", () => {
    const mesh = new FittingMesh();
    mesh.rise([0, 1, 0], 2).tri([0, 5, 0], [1, 2, 0], [0, 1, 1]);
    const sink = mesh.build().getAttribute("aSink");
    expect(sink.getX(0)).toBeCloseTo(0, 12);
    expect(sink.getY(0)).toBe(-3);
    expect(sink.getY(1)).toBeCloseTo(0, 12);
    expect(sink.getY(2)).toBeCloseTo(0, 12);
    expect(sink.getW(0)).toBe(0);
  });

  it("starts small parts later, so they wait for the hull to come nearer", () => {
    const mesh = new FittingMesh();
    mesh.rise([0, 1, 0], 0, true).tri([0, 1, 0], [1, 1, 0], [0, 1, 1]);
    expect(mesh.build().getAttribute("aSink").getW(0)).toBe(0.5);
  });

  it("builds in a frame, then returns to the hull's own", () => {
    const mesh = new FittingMesh();
    const frame = Points.frame([10, 0, 0], [1, 0, 0], [0, 0, 1]);
    mesh.at(frame, { depth: 1 }, () =>
      mesh.tri([0, 2, 0], [0, 2, 1], [1, 2, 0]),
    );
    mesh.tri([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    const position = mesh.build().getAttribute("position");
    expect(position.getX(0)).toBeCloseTo(12, 6);
    expect(position.getX(3)).toBe(0);
  });

  it("mirrors what it draws to the port side, facing out", () => {
    const mesh = new FittingMesh();
    mesh.mirror(() => mesh.tri([1, 0, 0], [2, 0, 0], [1, 1, 0]));
    const geometry = mesh.build();
    const position = geometry.getAttribute("position");
    expect(position.count).toBe(6);
    const xs = Array.from({ length: 6 }, (_, i) => position.getX(i));
    expect(xs.filter((x) => x < 0)).toHaveLength(3);
    const normal = geometry.getAttribute("normal");
    expect(normal.getZ(0)).toBeCloseTo(1, 3);
    expect(normal.getZ(3)).toBeCloseTo(1, 3);
  });
});
