import { describe, expect, it } from "bun:test";

import {
  type InstancedBufferAttribute,
  type InstancedMesh,
  Matrix4,
} from "three";

import { Disposal } from "../../disposal";
import type { HullSlot } from "../fleet-hulls";
import { HullMaterial } from "../hull-material";
import { FleetFittings } from "./fleet-fittings";

const slot = (
  kind: HullSlot["kind"],
  x: number,
  grow?: number,
  thrust?: number,
): HullSlot => ({
  kind,
  level: 0,
  matrix: new Matrix4().makeTranslation(x, 0, 0),
  band: 0x5dffa0,
  seed: x / 100,
  grow,
  thrust,
});
const meshes = (fleet: FleetFittings) =>
  fleet.group.children as InstancedMesh[];

describe("FleetFittings", () => {
  it("builds nothing until a hull comes close", () => {
    const fleet = new FleetFittings();
    fleet.draw([slot("agent", 1), slot("script", 2, 0)]);
    expect(meshes(fleet)).toHaveLength(0);
    expect(fleet.counts()).toEqual({});
  });

  it("draws one instanced mesh for each class, in the shared hull material, only for hulls that have grown", () => {
    const fleet = new FleetFittings();
    fleet.draw([
      slot("agent", 1, 0.4, 0.7),
      slot("agent", 2, 1),
      slot("agent", 3),
      slot("script", 4, 0.2),
    ]);
    expect(meshes(fleet)).toHaveLength(2);
    expect(fleet.counts()).toEqual({ agent: 2, script: 1 });
    const [agents] = meshes(fleet);
    expect(agents?.material).toBe(HullMaterial.shared());
    const live = agents?.geometry.getAttribute(
      "aLive",
    ) as InstancedBufferAttribute;
    expect([live.getX(0), live.getY(0)]).toEqual([
      0.4000000059604645, 0.699999988079071,
    ]);
    expect(live.getX(1)).toBe(1);
  });

  it("builds a class's fittings once and keeps them from frame to frame", () => {
    const fleet = new FleetFittings();
    fleet.draw([slot("script", 1, 1)]);
    const [first] = meshes(fleet);
    const position = first?.geometry.getAttribute("position");
    fleet.draw([slot("script", 1, 0.5)]);
    fleet.draw([]);
    expect(meshes(fleet)[0]).toBe(first as InstancedMesh);
    expect(first?.geometry.getAttribute("position")).toBe(
      position as NonNullable<typeof position>,
    );
    expect(first?.visible).toBe(false);
    expect(first?.count).toBe(0);
  });

  it("makes room for more hulls and keeps the geometry it built", () => {
    const fleet = new FleetFittings();
    fleet.draw([slot("script", 1, 1)]);
    const geometry = meshes(fleet)[0]?.geometry;
    fleet.draw([1, 2, 3, 4, 5].map((x) => slot("script", x, 1)));
    expect(meshes(fleet)).toHaveLength(1);
    expect(meshes(fleet)[0]?.count).toBe(5);
    expect(meshes(fleet)[0]?.geometry).toBe(
      geometry as NonNullable<typeof geometry>,
    );
  });

  it("is freed with its scene: the geometry goes, the shared material stays", () => {
    const fleet = new FleetFittings();
    fleet.draw([slot("script", 1, 1)]);
    let freed = 0;
    let material = 0;
    meshes(fleet)[0]?.geometry.addEventListener("dispose", () => freed++);
    HullMaterial.shared().addEventListener("dispose", () => material++);
    Disposal.free(fleet.group);
    expect(freed).toBe(1);
    expect(material).toBe(0);
  });
});
