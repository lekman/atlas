import { describe, expect, it } from "bun:test";

import { Group, type LineBasicMaterial } from "three";

import { ShipLaser } from "./ship-laser";

const ship = (over: object = {}) => ({
  id: "a",
  name: "a",
  systemId: "s",
  position: [0, 0, 0] as const,
  mode: "working" as const,
  status: "running" as const,
  laser: [0, 0, 10] as [number, number, number],
  heading: [0, 0, 1] as const,
  thrust: 0,
  kind: "agent" as const,
  ...over,
});

describe("ShipLaser", () => {
  it("fires from the nose to the rock in the working colour while the ship works", () => {
    const beam = ShipLaser.make();
    const group = new Group();
    group.scale.setScalar(2);
    ShipLaser.aim(beam, group, ship(), {
      time: 0,
      phase: 0,
      still: true,
      colour: 0x5dffa0,
    });
    expect(beam.laser.visible).toBe(true);
    const points = beam.laser.geometry.getAttribute("position");
    expect([points.getZ(0), points.getZ(1)]).toEqual([3, 10]);
    const material = beam.laser.material as LineBasicMaterial;
    expect(material.color.getHex()).toBe(0x5dffa0);
    // Under reduced motion it holds half lit.
    expect(material.opacity).toBeCloseTo(0.775);
    expect(beam.impact.position.z).toBe(10);
  });

  it("hides the laser and its glow when the ship is not working", () => {
    const beam = ShipLaser.make();
    ShipLaser.aim(beam, new Group(), ship({ mode: "parked" }), {
      time: 0,
      phase: 0,
      still: false,
      colour: 0,
    });
    expect([beam.laser.visible, beam.impact.visible]).toEqual([false, false]);
  });
});
