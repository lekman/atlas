// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { ShipDraw, TaskDraw } from "@atlas/starmap";
import { InstancedMesh, PerspectiveCamera, Sprite } from "three";

import { Rocks } from "./rocks";

const gold = { form: "metal", colour: 0x8b6914, glint: 0xf2dfa6 } as const;
const task = (over: Partial<TaskDraw> = {}): TaskDraw => ({
  id: "t",
  position: [1, 1, 1],
  size: 2,
  ore: gold,
  ...over,
});
const meshes = (rocks: Rocks) => {
  const found: InstancedMesh[] = [];
  rocks.group.traverse((o) => {
    if (o instanceof InstancedMesh && o.count) found.push(o);
  });
  return found;
};
const markers = (rocks: Rocks) =>
  rocks.group.children.filter((c) => c instanceof Sprite);
const hit = (rocks: Rocks) =>
  Array.from(meshes(rocks)[0]!.geometry.getAttribute("aHit").array).slice(0, 4);

describe("Rocks", () => {
  it("draws a rock and its marker per task, turns them with time, and takes away those gone", () => {
    const rocks = new Rocks();
    rocks.update([task(), task({ id: "u" })], 0);
    expect(markers(rocks)).toHaveLength(2);
    expect(Object.values(rocks.counts()).reduce((a, b) => a + b)).toBe(2);
    const before = Array.from(meshes(rocks)[0]!.instanceMatrix.array);
    rocks.update([task(), task({ id: "u" })], 100);
    expect(Array.from(meshes(rocks)[0]!.instanceMatrix.array)).not.toEqual(
      before,
    );
    rocks.update([]);
    expect(markers(rocks)).toHaveLength(0);
    expect(meshes(rocks)).toHaveLength(0);
  });

  it("holds still at full size under reduced motion", () => {
    const rocks = new Rocks();
    rocks.update([task()], 100, true);
    const first = Array.from(meshes(rocks)[0]!.instanceMatrix.array);
    rocks.update([task()], 200, true);
    expect(Array.from(meshes(rocks)[0]!.instanceMatrix.array)).toEqual(first);
    expect(first[0]).toBeCloseTo(2);
  });

  it("heats a rock where a ship's laser hits it, and no other", () => {
    const rocks = new Rocks();
    const ship = { laser: [3, 1, 1], rock: task() } as unknown as ShipDraw;
    rocks.update([task()], 0, true, [ship]);
    expect(hit(rocks).map((n) => Number(n.toFixed(3)))).toEqual([1, 0, 0, 0.6]);
    rocks.update([task()], 0, true, []);
    expect(hit(rocks)).toEqual([0, 0, 0, 0]);
  });

  it("draws a rock in full detail only near the camera, and marks it from afar", () => {
    const camera = new PerspectiveCamera();
    const rocks = new Rocks({ camera, size: { height: 600 } });
    rocks.update([task()], 0, true);
    expect(Object.keys(rocks.counts())[0]).toEndWith(":near");
    expect((markers(rocks)[0] as Sprite).material.opacity).toBe(0);
    camera.position.set(0, 0, 5000);
    rocks.update([task()], 0, true);
    expect(rocks.counts()[Object.keys(rocks.counts())[1]!]).toBe(1);
    expect((markers(rocks)[0] as Sprite).material.opacity).toBeGreaterThan(0.1);
  });
});
