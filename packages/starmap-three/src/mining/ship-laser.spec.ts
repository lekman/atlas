// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { ShipDraw } from "@atlas/starmap";
import { Group, type ShaderMaterial, Vector3 } from "three";

import { ShipLaser } from "./ship-laser";

const gold = { form: "metal", colour: 0x8b6914, glint: 0xf2dfa6 } as const;

const ship = (over: Partial<ShipDraw> = {}): ShipDraw => ({
  id: "a",
  name: "a",
  systemId: "s",
  position: [0, 0, 0],
  mode: "working",
  status: "running",
  laser: [0, 0, 10],
  rock: { id: "t", position: [0, 0, 12], size: 2, ore: gold },
  heading: [0, 0, 1],
  thrust: 0,
  kind: "agent",
  ...over,
});

const moment = {
  time: 3,
  phase: 1,
  still: false,
  colour: 0x5dffa0,
};

const body = () => {
  const group = new Group();
  group.scale.setScalar(2);
  return group;
};

describe("ShipLaser", () => {
  it("fires from the nose to the rock's surface, in the working colour, while the ship works", () => {
    const laser = ShipLaser.make();
    ShipLaser.aim(laser, body(), ship(), moment);
    expect(laser.group.visible).toBe(true);
    // The nose is 3 out and the hit 10, so the rod's middle is at 6.5 and it is 7 long.
    expect(laser.beam.position.z).toBeCloseTo(6.5);
    expect(laser.beam.scale.y).toBeCloseTo(7);
    expect(laser.impact.position.z).toBe(10);
    const { uniforms } = laser.beam.material;
    expect(uniforms.uColour!.value.getHex()).toBe(0x5dffa0);
  });

  it("flies sparks and the rock's own ore from the hit to the ship", () => {
    const laser = ShipLaser.make();
    ShipLaser.aim(laser, body(), ship(), moment);
    const { uniforms } = laser.sparks.material as ShaderMaterial;
    expect(laser.sparks.visible).toBe(true);
    expect(uniforms.uHit!.value).toEqual(new Vector3(0, 0, 10));
    expect(uniforms.uNose!.value.z).toBeCloseTo(3);
    expect(uniforms.uOre!.value.getHex()).toBe(gold.glint);
    expect(uniforms.uTime!.value).toBe(4);
  });

  it("holds half lit with nothing flying under reduced motion", () => {
    const laser = ShipLaser.make();
    ShipLaser.aim(laser, body(), ship(), { ...moment, still: true });
    expect(laser.sparks.visible).toBe(false);
    expect(laser.beam.material.uniforms.uTime!.value).toBe(0);
    expect(laser.beam.material.uniforms.uPower!.value).toBeCloseTo(0.925);
  });

  it("hides when the ship is not working", () => {
    const laser = ShipLaser.make();
    ShipLaser.aim(laser, body(), ship(), moment);
    ShipLaser.aim(laser, body(), ship({ mode: "parked" }), moment);
    expect(laser.group.visible).toBe(false);
  });
});
