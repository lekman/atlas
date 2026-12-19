// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { type InstancedBufferAttribute, Matrix4, Vector3 } from "three";

import { FleetHulls, type HullSlot } from "./fleet-hulls";
import { HullMaterial } from "./hull-material";

const slot = (
  kind: HullSlot["kind"],
  level: HullSlot["level"],
  x: number,
): HullSlot => ({
  kind,
  level,
  matrix: new Matrix4().makeTranslation(x, 0, 0),
  band: 0xffb340,
  seed: x / 100,
});

describe("FleetHulls", () => {
  it("draws one instanced mesh for each class and level, in the shared hull material", () => {
    const fleet = new FleetHulls();
    fleet.draw([
      slot("agent", 0, 1),
      slot("agent", 0, 2),
      slot("script", 2, 3),
    ]);
    expect([...fleet.all.keys()].sort()).toEqual(["agent:0", "script:2"]);
    const agents = fleet.all.get("agent:0")!;
    expect(agents.count).toBe(2);
    expect(agents.material).toBe(HullMaterial.shared());
    expect(agents.frustumCulled).toBe(false);
    const at = new Matrix4();
    agents.getMatrixAt(1, at);
    expect(new Vector3().setFromMatrixPosition(at).x).toBe(2);
    const seed = agents.geometry.getAttribute(
      "aSeed",
    ) as InstancedBufferAttribute;
    expect(seed.getX(1)).toBeCloseTo(0.02, 6);
  });

  it("draws nothing of a class and level a frame leaves out", () => {
    const fleet = new FleetHulls();
    fleet.draw([slot("agent", 0, 1)]);
    fleet.draw([slot("agent", 1, 1)]);
    expect(fleet.all.get("agent:0")!.count).toBe(0);
    expect(fleet.all.get("agent:1")!.count).toBe(1);
  });

  it("replaces a mesh that grows, frees the old one, and keeps every hull in place", () => {
    const fleet = new FleetHulls();
    fleet.draw([slot("agent", 1, 1)]);
    const small = fleet.all.get("agent:1")!;
    let freed = false;
    small.geometry.addEventListener("dispose", () => void (freed = true));
    const many = Array.from({ length: 12 }, (_, i) => slot("agent", 1, i));
    fleet.draw(many);
    const grown = fleet.all.get("agent:1")!;
    expect(grown).not.toBe(small);
    expect(freed).toBe(true);
    expect(fleet.group.children).toEqual([grown]);
    const at = new Matrix4();
    grown.getMatrixAt(11, at);
    expect(new Vector3().setFromMatrixPosition(at).x).toBe(11);
    const seed = grown.geometry.getAttribute(
      "aSeed",
    ) as InstancedBufferAttribute;
    expect(seed.getX(11)).toBeCloseTo(0.11, 6);
  });

  it("gives back room it no longer needs", () => {
    const fleet = new FleetHulls();
    fleet.draw(Array.from({ length: 40 }, (_, i) => slot("agent", 2, i)));
    expect(fleet.all.get("agent:2")!.instanceMatrix.count).toBe(80);
    fleet.draw([slot("agent", 2, 0)]);
    expect(fleet.all.get("agent:2")!.instanceMatrix.count).toBe(8);
    fleet.draw(Array.from({ length: 40 }, (_, i) => slot("agent", 2, i)));
    fleet.draw([]);
    expect(fleet.all.has("agent:2")).toBe(false);
  });

  it("makes a larger mesh when a class has more ships than room, and keeps one mesh for it", () => {
    const fleet = new FleetHulls();
    const many = Array.from({ length: 20 }, (_, i) => slot("commander", 1, i));
    fleet.draw(many);
    const mesh = fleet.all.get("commander:1")!;
    expect(mesh.count).toBe(20);
    expect(mesh.instanceMatrix.count).toBeGreaterThanOrEqual(20);
    expect(fleet.group.children).toHaveLength(1);
    const at = new Matrix4();
    mesh.getMatrixAt(19, at);
    expect(new Vector3().setFromMatrixPosition(at).x).toBe(19);
  });
});
