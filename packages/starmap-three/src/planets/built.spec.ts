// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";
import { Mesh } from "three";

import { BuiltWorlds } from "./built";

const meshes = (group: { traverse(f: (o: unknown) => void): void }) => {
  let n = 0;
  group.traverse((o) => void (o instanceof Mesh && n++));
  return n;
};

describe("BuiltWorlds", () => {
  it("builds a ring habitat that turns its band", () => {
    const ring = BuiltWorlds.ringHabitat(10, 3, PLANET_COLOURS);
    expect(meshes(ring.group)).toBeGreaterThanOrEqual(4);
    ring.spin(50);
    expect(ring.group.children[0]!.rotation.y).toBeCloseTo(1, 6);
  });

  it("builds a belt station whose wheel turns faster than its rock", () => {
    const station = BuiltWorlds.beltStation(10, 3, PLANET_COLOURS);
    station.spin(10);
    const [core, wheel] = station.group.children;
    expect(wheel!.rotation.y).toBeGreaterThan(core!.rotation.y);
  });
});
