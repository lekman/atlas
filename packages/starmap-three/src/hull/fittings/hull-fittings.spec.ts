import { describe, expect, it } from "bun:test";

import type { ShipKind } from "@atlas/starmap";

import { HullClasses } from "../hull-classes";
import { HullFittings } from "./hull-fittings";

const KINDS: readonly ShipKind[] = ["script", "agent", "commander"];

/** The most triangles each class's close-up may add: the stated limit, about a fifth above what it has. */
const LIMIT: Record<ShipKind, number> = {
  script: 16_000,
  agent: 30_000,
  commander: 70_000,
};

describe("HullFittings", () => {
  it("adds ten times the hull's own triangles or more, within each class's limit", () => {
    for (const kind of KINDS) {
      const triangles =
        HullFittings.geometry(kind).getAttribute("position").count / 3;
      const hull = HullClasses.geometry(kind, 0);
      const own =
        (hull.index?.count ?? hull.getAttribute("position").count) / 3;
      expect(triangles).toBeGreaterThanOrEqual(own * 10);
      expect(triangles).toBeLessThanOrEqual(LIMIT[kind]);
    }
  });

  it("keeps each class's length: no fitting reaches past the hull's nose or tail", () => {
    for (const kind of KINDS) {
      const box = HullFittings.geometry(kind).boundingBox;
      const hull = HullClasses.bounds(kind);
      expect(box?.min.z).toBeGreaterThanOrEqual(hull.min.z);
      expect(box?.max.z).toBeLessThanOrEqual(hull.max.z);
      // Fittings stand on the skin: a mast or a turret taller than the hull, never a different shape.
      const reach = (hull.max.z - hull.min.z) * 0.1;
      expect(box?.max.x).toBeLessThanOrEqual(hull.max.x + reach);
      expect(box?.max.y).toBeLessThanOrEqual(hull.max.y + reach);
      expect(box?.min.y).toBeGreaterThanOrEqual(hull.min.y - reach);
    }
  });

  it("has no NaN in any attribute, and a sink that only ever pulls a vertex down into the hull", () => {
    for (const kind of KINDS) {
      const geometry = HullFittings.geometry(kind);
      for (const attribute of Object.values(geometry.attributes))
        expect(
          Array.from(attribute.array as ArrayLike<number>).every(
            Number.isFinite,
          ),
        ).toBe(true);
      const sink = geometry.getAttribute("aSink");
      const reach = HullClasses.of(kind).length * 0.2;
      for (let i = 0; i < sink.count; i += 97) {
        expect(
          Math.hypot(sink.getX(i), sink.getY(i), sink.getZ(i)),
        ).toBeLessThan(reach);
        expect([0, 0.5]).toContain(sink.getW(i));
      }
    }
  });

  it("builds the same fittings every time, port and starboard alike where the hull is", () => {
    for (const kind of KINDS) {
      const [a, b] = [HullFittings.geometry(kind), HullFittings.geometry(kind)];
      expect(Array.from(b.getAttribute("position").array)).toEqual(
        Array.from(a.getAttribute("position").array),
      );
      expect(Array.from(b.getAttribute("aMask").array)).toEqual(
        Array.from(a.getAttribute("aMask").array),
      );
      // The frigate carries its bridge to one side, so only the other two mirror.
      if (kind !== "agent")
        expect(a.boundingBox?.min.x).toBeCloseTo(
          -(a.boundingBox?.max.x ?? 0),
          1,
        );
    }
  });

  it("carries what the hull shader reads, packed small", () => {
    const geometry = HullFittings.geometry("script");
    expect(Object.keys(geometry.attributes).sort()).toEqual([
      "aAO",
      "aMask",
      "aSink",
      "normal",
      "position",
    ]);
    let bytes = 0;
    for (const attribute of Object.values(geometry.attributes))
      bytes += (attribute.array as Float32Array).byteLength;
    expect(bytes / geometry.getAttribute("position").count).toBe(
      12 + 6 + 4 + 1 + 16,
    );
  });
});
