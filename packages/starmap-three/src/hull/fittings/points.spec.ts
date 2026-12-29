import { describe, expect, it } from "bun:test";

import { Points } from "./points";

describe("Points", () => {
  it("adds, subtracts, scales and measures points", () => {
    expect(Points.add([1, 2, 3], [1, 0, -1], 2)).toEqual([3, 2, 1]);
    expect(Points.sub([1, 2, 3], [1, 0, -1])).toEqual([0, 2, 4]);
    expect(Points.dot([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(Points.cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(Points.lerp([0, 0, 0], [2, 4, 6], 0.5)).toEqual([1, 2, 3]);
    expect(Math.hypot(...Points.unit([3, 0, 4]))).toBeCloseTo(1, 12);
  });

  it("leaves a point where it is in the hull's own frame", () => {
    expect(Points.place(Points.HULL, [1, 2, 3])).toEqual([1, 2, 3]);
    expect(Points.turn(Points.HULL, [1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("stands a frame on a surface: y along its outward side, z along the hull, all at right angles", () => {
    const frame = Points.frame([10, 0, 5], [1, 0, 0], [0, 0, 1]);
    const up = Points.turn(frame, [0, 1, 0]);
    const along = Points.turn(frame, [0, 0, 1]);
    const across = Points.turn(frame, [1, 0, 0]);
    expect(up[0]).toBeCloseTo(1, 12);
    expect(along[2]).toBeCloseTo(1, 12);
    expect(Points.dot(up, along)).toBeCloseTo(0, 12);
    expect(Points.dot(up, across)).toBeCloseTo(0, 12);
    expect(Math.hypot(...across)).toBeCloseTo(1, 12);
    const placed = Points.place(frame, [0, 2, 0]);
    expect(placed[0]).toBeCloseTo(12, 12);
    expect(placed[2]).toBeCloseTo(5, 12);
  });
});
