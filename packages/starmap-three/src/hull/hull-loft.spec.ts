// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { ShapeUtils, Vector2, Vector3 } from "three";

import { HullLoft } from "./hull-loft";

const stations = [
  { z: -2, w: 1, h: 1 },
  { z: 2, w: 0.5, h: 0.5, y: 1 },
];

describe("HullLoft", () => {
  it("joins the rings and caps both ends, eight sides around a chamfered box", () => {
    const geometry = HullLoft.geometry(stations);
    // Eight sides of two triangles, and two caps of six triangles.
    expect(geometry.getAttribute("position").count / 3).toBe(8 * 2 + 2 * 6);
  });

  it("faces every triangle away from the hull's middle line", () => {
    const geometry = HullLoft.geometry(stations, undefined, 3);
    geometry.computeBoundingBox();
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    for (let i = 0; i < position.count; i += 3) {
      const centre = new Vector3();
      for (let k = 0; k < 3; k++)
        centre.add(new Vector3().fromBufferAttribute(position, i + k));
      centre.divideScalar(3);
      const out = centre.sub(new Vector3(3, 0.5, 0));
      expect(
        new Vector3().fromBufferAttribute(normal, i).dot(out),
      ).toBeGreaterThan(0);
    }
  });

  it("caps a section with a notch inside its outline, facing the way a convex cap does", () => {
    const notched = [
      [0.4, -1],
      [1, -0.3],
      [0.5, 0],
      [1, 0.3],
      [0.4, 1],
    ] as const;
    const ring = [
      ...notched,
      ...[...notched].reverse().map(([x, y]) => [-x, y] as const),
    ];
    const contour = ring.map(([x, y]) => new Vector2(x, y));
    const whole = ShapeUtils.area(contour);
    const caps = HullLoft.cap(ring);
    expect(caps).toHaveLength(ring.length - 2);
    let covered = 0;
    for (const [a, b, c] of caps) {
      const area = ShapeUtils.area([contour[a]!, contour[b]!, contour[c]!]);
      expect(Math.sign(area)).toBe(Math.sign(whole));
      covered += area;
    }
    expect(covered).toBeCloseTo(whole, 9);
  });

  it("stretches each ring to its station and sets it off to the side", () => {
    const geometry = HullLoft.geometry(stations, undefined, 3);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.min.x).toBeCloseTo(2);
    expect(box.max.x).toBeCloseTo(4);
    expect(box.max.y).toBeCloseTo(1.5);
    expect(box.max.z).toBeCloseTo(2);
  });
});
