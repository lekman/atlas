import { describe, expect, it } from "bun:test";

import { Vector3 } from "three";

import { FINISH, HullKit } from "./hull-kit";

describe("HullKit", () => {
  it("marks every vertex with its part's finish and cavity light", () => {
    const geometry = new HullKit()
      .box([0, 0, 0], [1, 1, 1], "plate", 1)
      .tube([0, 0], [2, 3], [0.5, 0.5], "drive", 0.5)
      .build();
    const mask = geometry.getAttribute("aMask");
    const ao = geometry.getAttribute("aAO");
    expect(mask.getY(0)).toBe(FINISH.plate[1]);
    expect(mask.getY(mask.count - 1)).toBeCloseTo(FINISH.drive[1]);
    expect(ao.getX(0)).toBe(1);
    expect(ao.getX(ao.count - 1)).toBe(0.5);
  });

  it("mirrors parts to the left with their faces still pointing out", () => {
    const kit = new HullKit();
    const mirrored = kit
      .mirror(() => kit.box([3, 0, 0], [1, 1, 1], "plate", 1))
      .build();
    const position = mirrored.getAttribute("position");
    const normal = mirrored.getAttribute("normal");
    expect(position.count).toBe(72);
    for (let i = 36; i < 72; i += 3) {
      const a = new Vector3().fromBufferAttribute(position, i);
      const b = new Vector3().fromBufferAttribute(position, i + 1);
      const c = new Vector3().fromBufferAttribute(position, i + 2);
      const facing = b.clone().sub(a).cross(c.clone().sub(a));
      expect(
        facing.dot(new Vector3().fromBufferAttribute(normal, i)),
      ).toBeGreaterThan(0);
      expect(a.x).toBeLessThan(0);
    }
  });

  it("stands a tube upright when asked", () => {
    const geometry = new HullKit()
      .tube([0, 0], [4, 6], [1, 1], "metal", 1, { upright: true })
      .build();
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBeCloseTo(4);
    expect(geometry.boundingBox!.max.y).toBeCloseTo(6);
  });
});
