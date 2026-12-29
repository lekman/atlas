// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import {
  BoxGeometry,
  type InstancedBufferAttribute,
  MeshBasicMaterial,
} from "three";

import { HullInstances } from "./hull-instances";

const mesh = () =>
  HullInstances.make(new BoxGeometry(), new MeshBasicMaterial(), 3, 54);
const attribute = (made: ReturnType<typeof mesh>, name: string) =>
  made.geometry.getAttribute(name) as InstancedBufferAttribute;

describe("HullInstances", () => {
  it("gives every instance the hull's radius and room for a band and a seed", () => {
    const made = mesh();
    expect(made.count).toBe(3);
    expect([...attribute(made, "aHullR").array]).toEqual([54, 54, 54]);
    expect(attribute(made, "aBand").itemSize).toBe(3);
    expect(attribute(made, "aSeed").count).toBe(3);
  });

  it("is culled by its geometry's bounds, so a hull out of view costs nothing", () => {
    const made = mesh();
    expect(made.frustumCulled).toBe(true);
    made.computeBoundingSphere();
    expect(made.boundingSphere!.radius).toBeCloseTo(Math.sqrt(3) / 2, 5);
  });

  it("paints a band in the linear colour, and uploads only when it changes", () => {
    const made = mesh();
    const band = attribute(made, "aBand");
    HullInstances.paint(made, 1, 0xffb340);
    expect(band.getX(1)).toBeCloseTo(1);
    expect(band.getY(1)).toBeCloseTo(0.451, 2);
    const version = band.version;
    HullInstances.paint(made, 1, 0xffb340);
    expect(band.version).toBe(version);
  });

  it("seeds one instance, and uploads only when the seed changes", () => {
    const made = mesh();
    HullInstances.seed(made, 2, 0.25);
    expect(attribute(made, "aSeed").getX(2)).toBe(0.25);
    const version = attribute(made, "aSeed").version;
    HullInstances.seed(made, 2, 0.25);
    expect(attribute(made, "aSeed").version).toBe(version);
  });

  it("tells one instance how far its fittings have risen and how hard it burns, and uploads only new values", () => {
    const made = mesh();
    expect(attribute(made, "aLive").itemSize).toBe(2);
    HullInstances.live(made, 1, 0.5, 0.25);
    expect([
      attribute(made, "aLive").getX(1),
      attribute(made, "aLive").getY(1),
    ]).toEqual([0.5, 0.25]);
    expect(attribute(made, "aLive").getX(0)).toBe(0);
    const version = attribute(made, "aLive").version;
    HullInstances.live(made, 1, 0.5, 0.25);
    expect(attribute(made, "aLive").version).toBe(version);
    HullInstances.live(made, 1, 0.6, 0.25);
    expect(attribute(made, "aLive").version).toBeGreaterThan(version);
  });
});
