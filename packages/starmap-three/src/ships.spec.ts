// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import {
  type Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Texture,
} from "three";

import { HullMaterial } from "./hull/hull-material";
import { SHIP_SCALE } from "./ship-size";
import { Ships } from "./ships";

const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;
const ship = (id: string, over: object = {}) => ({
  id,
  name: id,
  systemId: "s",
  position: [1, 2, 3] as const,
  mode: "parked" as const,
  status: "idle" as const,
  laser: null,
  rock: null,
  heading: [0, 0, 1] as const,
  thrust: 0,
  kind: "agent" as const,
  ...over,
});

describe("Ships", () => {
  it("adds and removes ships as the frames name them", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update([ship("a"), ship("b")], 0, false);
    expect(ships.hulls().map((h) => h.name)).toEqual(["a", "b"]);
    expect(ships.hulls()[0]!.position.toArray()).toEqual([1, 2, 3]);
    ships.update([], 1, false);
    expect(ships.hulls()).toEqual([]);
  });

  it("draws every hull of a class in one mesh, however many ships fly it", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update(
      [ship("a"), ship("b"), ship("c"), ship("s", { kind: "script" })],
      0,
      false,
    );
    expect(ships.hullCounts()).toEqual({ "agent:0": 3, "script:0": 1 });
  });

  it("fires a laser only while a ship works a rock", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    const ore = { form: "metal", colour: 0x8b6914, glint: 0xf2dfa6 } as const;
    const rock = { id: "t", position: [5, 6, 7], size: 2, ore };
    ships.update(
      [ship("a", { mode: "working", laser: [4, 5, 6], rock })],
      0,
      false,
    );
    const firing = () => {
      let count = 0;
      ships.group.traverseVisible(
        (c) => void (count += c.type === "Points" ? 1 : 0),
      );
      return count;
    };
    expect(firing()).toBe(1);
    ships.update([ship("a")], 1, false);
    expect(firing()).toBe(0);
  });

  it("lights every ship from the sky, those that come later too", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update([ship("a")], 0, false);
    const sky = new Texture();
    ships.light(sky);
    ships.update([ship("a"), ship("b")], 1, false);
    for (const hull of ships.hulls())
      hull.traverse((o) => {
        const material = (o as Mesh).material;
        if (material instanceof MeshStandardMaterial)
          expect(material.envMap).toBe(sky);
      });
  });

  it("takes its own sky back after another scene's ships bound theirs to the shared materials", () => {
    const mine = new Ships();
    const theirs = new Ships();
    for (const ships of [mine, theirs]) {
      ships.setPalette(palette);
      ships.update([ship("a")], 0, false);
    }
    const sky = new Texture();
    mine.light(sky);
    theirs.light(new Texture());
    mine.light(sky);
    mine.hulls()[0]!.traverse((o) => {
      const material = (o as Mesh).material;
      if (material instanceof MeshStandardMaterial)
        expect(material.envMap).toBe(sky);
    });
  });

  it("flies each kind of worker in its own class, the commander largest", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update(
      [
        ship("s", { kind: "script" }),
        ship("a"),
        ship("c", { kind: "commander" }),
      ],
      0,
      false,
    );
    const [script, agent, commander] = ships.hulls().map((g) => g.scale.x);
    expect(script!).toBeLessThan(agent!);
    expect(commander!).toBeGreaterThan(agent! * 2);
  });

  it("takes its sky off the shared hull as its scene goes, and leaves another scene's sky", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update([ship("a")], 0, false);
    const sky = new Texture();
    ships.light(sky);
    ships.release();
    expect(HullMaterial.shared().envMap).toBeNull();
    const other = new Texture();
    ships.light(sky);
    HullMaterial.shared().envMap = other;
    ships.release();
    expect(HullMaterial.shared().envMap).toBe(other);
    HullMaterial.shared().envMap = null;
  });

  it("builds a new hull when a ship's kind changes, as when it is made the carrier", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update([ship("a")], 0, false);
    const before = ships.hulls()[0]!;
    ships.update([ship("a", { kind: "commander" })], 1, false);
    const after = ships.hulls();
    expect(after).toHaveLength(1);
    expect(after[0]).not.toBe(before);
    expect(ships.group.children).not.toContain(before);
  });

  it("keeps its true scale up close and grows to the floor from afar", () => {
    const camera = new PerspectiveCamera(50, 16 / 9, 0.5, 60_000);
    const ships = new Ships({ camera, size: { height: 720 } });
    ships.setPalette(palette);
    camera.position.set(1, 2, 11);
    ships.update([ship("a")], 0, false);
    expect(ships.hulls()[0]!.scale.x).toBe(SHIP_SCALE);
    camera.position.set(1, 2, 743);
    ships.update([ship("a")], 1, false);
    const far = ships.hulls()[0]!.scale.x;
    expect(far).toBeGreaterThan(SHIP_SCALE * 10);
    ships.update([ship("a")], 2, false);
    expect(ships.hulls()[0]!.scale.x).toBe(far);
  });
});
