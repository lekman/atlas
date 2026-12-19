// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { CarrierPods, POD, PYLONS } from "./carrier-pods";
import type { HullLevel } from "./hull-detail";
import { HullKit } from "./hull-kit";
import { HullShapes } from "./hull-shape";

/** The pods alone at `level`. */
const pods = (level: HullLevel) => {
  const kit = new HullKit(level, 630);
  CarrierPods.add(kit, level);
  return HullShapes.of(kit.build());
};

describe("CarrierPods", () => {
  const [near, middle, far] = ([0, 1, 2] as const).map(pods);

  it("rides alongside the rear half of the hull, one pod each side", () => {
    expect(POD.z1).toBeLessThan(0);
    expect(near!.width).toBeCloseTo((POD.x + POD.w + 0.8) * 2, 0);
    expect(Math.abs(near!.balance)).toBeLessThan(0.001);
  });

  it("sets each pylon within the pod's length, reaching from the hull into the pod", () => {
    for (const [a, b] of PYLONS.spans) {
      expect(a).toBeGreaterThan(POD.z0);
      expect(b).toBeLessThan(POD.z1);
    }
    expect(PYLONS.x1).toBeGreaterThan(POD.x - POD.w);
    expect(PYLONS.x1).toBeLessThan(POD.x);
  });

  it("keeps fewer sides and fittings at each coarser level", () => {
    expect(near!.triangles).toBeGreaterThan(middle!.triangles);
    expect(middle!.triangles).toBeGreaterThan(far!.triangles);
  });

  it("lights its hangar edge, landing strip and drive up close, and nothing from afar", () => {
    expect(near!.lit).toBeGreaterThan(0);
    expect(near!.lit).toBeLessThan(0.25);
    expect(far!.lit).toBe(0);
  });
});
