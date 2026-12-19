// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { CarrierSpine } from "./carrier-spine";
import type { HullLevel } from "./hull-detail";
import { HullKit } from "./hull-kit";

/** The spine alone at `level`. */
const spine = (level: HullLevel) => {
  const kit = new HullKit(level, 630);
  CarrierSpine.add(kit, level);
  return kit.build();
};

describe("CarrierSpine", () => {
  it("rises above the hull's flat back, which tops out at 34 metres", () => {
    for (const level of [0, 1, 2] as const) {
      const geometry = spine(level);
      geometry.computeBoundingBox();
      expect(geometry.boundingBox!.max.y).toBeGreaterThan(50);
    }
  });

  it("lays out its fittings the same way on every build", () => {
    const a = spine(0).getAttribute("position").array;
    const b = spine(0).getAttribute("position").array;
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it("stands the mast to starboard up close, so the hull is not a mirror image", () => {
    const position = spine(0).getAttribute("position");
    let top = 0;
    for (let i = 1; i < position.count; i++)
      if (position.getY(i) > position.getY(top)) top = i;
    expect(position.getX(top)).toBeGreaterThan(0);
  });

  it("keeps the ridge, its conduits and the bridge's base further out, and leaves the fittings for up close", () => {
    const count = (level: HullLevel) =>
      spine(level).getAttribute("position").count / 3;
    expect(count(0)).toBeGreaterThan(count(1) * 3);
    expect(count(1)).toBeGreaterThan(count(2));
  });
});
