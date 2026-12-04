import { describe, expect, it } from "bun:test";

import { Vectors } from "./vectors";

describe("Vectors", () => {
  it("adds, subtracts, scales and measures", () => {
    expect(Vectors.add([1, 2, 3], [1, 1, 1])).toEqual([2, 3, 4]);
    expect(Vectors.subtract([1, 2, 3], [1, 1, 1])).toEqual([0, 1, 2]);
    expect(Vectors.scale([1, 2, 3], 2)).toEqual([2, 4, 6]);
    expect(Vectors.dot([1, 0, 0], [0, 1, 0])).toBe(0);
    expect(Vectors.distance([0, 0, 0], [3, 4, 0])).toBe(5);
    expect(Vectors.lerp([0, 0, 0], [10, 0, 0], 0.25)).toEqual([2.5, 0, 0]);
  });

  it("finds how close a segment passes to a point, ends included", () => {
    expect(Vectors.closestApproach([-10, 0, 0], [10, 0, 0], [0, 5, 0])).toBe(5);
    expect(Vectors.closestApproach([0, 0, 0], [10, 0, 0], [-3, 4, 0])).toBe(5);
    expect(Vectors.closestApproach([1, 1, 1], [1, 1, 1], [1, 1, 4])).toBe(3);
  });
});
