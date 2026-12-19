// biome-ignore-all lint/style/useImportType: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { InstancedMesh, Matrix4 } from "three";

import { RockField, type RockSlot } from "./rock-field";

const slot = (over: Partial<RockSlot> = {}): RockSlot => ({
  form: "metal",
  shape: 0,
  near: false,
  matrix: new Matrix4(),
  seed: 0.5,
  colour: 0xffffff,
  glint: 0x000000,
  hit: [0, 0, 0, 0],
  ...over,
});

describe("RockField", () => {
  it("draws rocks of one shape in one call", () => {
    const field = new RockField();
    field.draw([slot(), slot(), slot({ form: "crystal" }), slot({ shape: 1 })]);
    expect(field.counts()).toEqual({
      "metal:0:far": 2,
      "crystal:0:far": 1,
      "metal:1:far": 1,
    });
    field.draw([slot()]);
    expect(field.counts()["crystal:0:far"]).toBe(0);
  });

  it("makes room for more rocks than it started with", () => {
    const field = new RockField();
    field.draw([slot()]);
    field.draw(Array.from({ length: 50 }, () => slot()));
    expect(field.counts()).toEqual({ "metal:0:far": 50 });
    expect(field.group.children).toHaveLength(1);
  });

  it("paints each rock's ore, and says which rocks hold crystals", () => {
    const field = new RockField();
    field.draw([slot({ form: "crystal", hit: [0, 1, 0, 0.5] })]);
    const { geometry } = field.group.children[0] as InstancedMesh;
    const first = (name: string, n: number) =>
      Array.from(geometry.getAttribute(name).array).slice(0, n);
    expect(first("aMineral", 3)).toEqual([1, 1, 1]);
    expect(first("aRock", 3)).toEqual([0.5, 1, 1]);
    expect(first("aHit", 4)).toEqual([0, 1, 0, 0.5]);
  });
});
