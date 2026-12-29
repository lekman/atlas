import { describe, expect, it } from "bun:test";

import { PerspectiveCamera } from "three";

import { ShipHulls } from "./ship-hulls";
import { ShipModel } from "./ship-model";

const at = (id: string, z: number, kind: "agent" | "commander" = "agent") => {
  const parts = ShipModel.build(id, 1, kind);
  parts.group.position.set(0, 0, z);
  return parts;
};

describe("ShipHulls", () => {
  it("draws every hull at full detail when there is no view", () => {
    const hulls = new ShipHulls();
    hulls.draw([at("a", 0), at("b", -500), at("c", 0, "commander")]);
    expect(hulls.counts()).toEqual({ "agent:0": 2, "commander:0": 1 });
  });

  it("draws a near hull in full, a far one as its outline, and none behind the camera", () => {
    const camera = new PerspectiveCamera(50, 16 / 9, 0.5, 60_000);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    const hulls = new ShipHulls({ camera, size: { height: 900 } });
    hulls.draw([at("near", 4), at("far", -400), at("behind", 40)]);
    expect(hulls.counts()).toEqual({ "agent:0": 1, "agent:2": 1 });
  });

  it("measures a hull by its depth along the view, so one at the edge draws at the level of one in the middle", () => {
    const camera = new PerspectiveCamera(50, 16 / 9, 0.5, 60_000);
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);
    const hulls = new ShipHulls({ camera, size: { height: 900 } });
    const middle = at("middle", -15);
    const edge = at("edge", -15);
    edge.group.position.x = 10;
    hulls.draw([middle, edge]);
    expect(hulls.counts()).toEqual({ "agent:0": 2 });
  });

  it("keeps a ship's level as it nears a threshold, and changes it once it is past", () => {
    const camera = new PerspectiveCamera(50, 1, 0.5, 60_000);
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);
    const hulls = new ShipHulls({ camera, size: { height: 900 } });
    const ship = at("a", -2);
    hulls.draw([ship]);
    expect(hulls.counts()["agent:0"]).toBe(1);
    // 2.925 units fill 160 pixels of 900 at about 17.6 units; just past that it holds.
    ship.group.position.z = -18;
    hulls.draw([ship]);
    expect(hulls.counts()["agent:0"]).toBe(1);
    ship.group.position.z = -22;
    hulls.draw([ship]);
    expect(hulls.counts()["agent:1"]).toBe(1);
  });

  it("raises a hull's fittings only when it is long on screen, and draws them in one mesh for its class", () => {
    const camera = new PerspectiveCamera(50, 16 / 9, 0.5, 60_000);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    const hulls = new ShipHulls({ camera, size: { height: 1000 } });
    const [near, mid, far] = [at("near", 7.5), at("mid", 0), at("far", -400)];
    hulls.draw([near, mid, far]);
    expect(near.close).toBe(1);
    expect(mid.close).toBeGreaterThan(0);
    expect(mid.close).toBeLessThan(1);
    expect(far.close).toBe(0);
    expect(hulls.fittings.counts()).toEqual({ agent: 2 });
    expect(hulls.fittings.group.children).toHaveLength(1);
  });

  it("builds no fittings for a fleet seen from afar", () => {
    const camera = new PerspectiveCamera(50, 16 / 9, 0.5, 60_000);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    const hulls = new ShipHulls({ camera, size: { height: 1000 } });
    hulls.draw([at("a", -30), at("b", -60), at("c", -400, "commander")]);
    expect(hulls.fittings.group.children).toHaveLength(0);
  });
});
