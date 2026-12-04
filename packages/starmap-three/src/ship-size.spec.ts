import { describe, expect, it } from "bun:test";

import { PLANET_RADIUS } from "@atlas/starmap";
import { Box3, Mesh } from "three";

import { ShipModel } from "./ship-model";
import { SHIP_FLOOR, SHIP_LENGTH, SHIP_SCALE, ShipSize } from "./ship-size";

/** How many pixels a ship's length covers at `scale`, `distance` from a 50-degree camera on a 720-pixel view. */
const pixels = (scale: number, distance: number) =>
  (SHIP_LENGTH * scale * 720) / (2 * distance * Math.tan((50 * Math.PI) / 360));

describe("ShipSize", () => {
  it("measures the model's length as SHIP_LENGTH, nose tip to engine bell", () => {
    const parts = ShipModel.build("a", 1);
    const box = new Box3();
    parts.group.traverse((o) => {
      if (o instanceof Mesh && o !== parts.plume) box.expandByObject(o);
    });
    expect(box.max.z - box.min.z).toBeCloseTo(SHIP_LENGTH, 3);
  });

  it("draws a ship about a twentieth of a planet's width up close", () => {
    const middle = PLANET_RADIUS[0] + PLANET_RADIUS[1];
    const ratio = middle / (SHIP_LENGTH * SHIP_SCALE);
    expect(ratio).toBeGreaterThan(19);
    expect(ratio).toBeLessThan(21);
    expect(ShipSize.scale(8, 50, 720)).toBe(SHIP_SCALE);
  });

  it("keeps a ship's length at the floor once its true size would draw smaller", () => {
    for (const distance of [100, 740, 2000, 6000]) {
      const scale = ShipSize.scale(distance, 50, 720);
      expect(scale).toBeGreaterThan(SHIP_SCALE);
      expect(pixels(scale, distance)).toBeCloseTo(SHIP_FLOOR, 6);
    }
  });

  it("meets the floor exactly where the true size stops being enough", () => {
    const meets =
      (SHIP_LENGTH * SHIP_SCALE * 720) /
      (2 * SHIP_FLOOR * Math.tan((50 * Math.PI) / 360));
    expect(pixels(SHIP_SCALE, meets)).toBeCloseTo(SHIP_FLOOR, 6);
    expect(ShipSize.scale(meets * 0.99, 50, 720)).toBe(SHIP_SCALE);
    expect(ShipSize.scale(meets * 1.01, 50, 720)).toBeGreaterThan(SHIP_SCALE);
  });

  it("draws a class its factor times the frigate up close, and every class at the same floor from afar", () => {
    expect(ShipSize.scale(8, 50, 720, 2.4)).toBeCloseTo(SHIP_SCALE * 2.4);
    expect(ShipSize.scale(8, 50, 720, 0.6)).toBeCloseTo(SHIP_SCALE * 0.6);
    const far = ShipSize.scale(6000, 50, 720);
    expect(ShipSize.scale(6000, 50, 720, 2.4)).toBe(far);
    expect(ShipSize.scale(6000, 50, 720, 0.6)).toBe(far);
  });

  it("gives the same scale for the same view, and survives a zero height", () => {
    expect(ShipSize.scale(740, 50, 720)).toBe(ShipSize.scale(740, 50, 720));
    expect(Number.isFinite(ShipSize.scale(740, 50, 0))).toBe(true);
  });
});
