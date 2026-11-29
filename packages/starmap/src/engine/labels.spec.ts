import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Draw } from "./draw";
import { Labels } from "./labels";

const galaxy = GalaxyLayout.build(sampleDataset);
const parts = {
  planets: Draw.planets(galaxy, 0, false),
  tasks: Draw.tasks(galaxy, 0, false),
  ships: Draw.ships(Fleet.fromDataset(sampleDataset, galaxy), galaxy, 0, false),
};

describe("Labels", () => {
  it("fades over the last quarter of the reach, and always shows with none", () => {
    expect(Labels.fade(0, 100)).toBe(1);
    expect(Labels.fade(87.5, 100)).toBeCloseTo(0.5, 6);
    expect(Labels.fade(100, 100)).toBe(0);
    expect(Labels.fade(1e9, 0)).toBe(1);
  });

  it("names every system from afar, with the real term underneath", () => {
    const far = {
      position: [0, 1e6, 0] as const,
      target: [0, 0, 0] as const,
      fov: 50,
    };
    const labels = Labels.draw(galaxy, parts, far, "3d");
    expect(labels.map((l) => l.kind)).toEqual(
      galaxy.systems.map(() => "system"),
    );
    const home = sampleDataset.clients.find((c) => c.home)?.id;
    for (const l of labels)
      expect(l.detail).toBe(
        l.id === home ? "system · company" : "system · client",
      );
  });

  it("names a planet and its rocks close up, and more from the Chart view", () => {
    const planet = parts.planets[0]!;
    const near = {
      position: planet.position,
      target: [0, 0, 0] as const,
      fov: 50,
    };
    const close = Labels.draw(galaxy, parts, near, "3d");
    const named = close.find((l) => l.id === planet.id)!;
    expect(named.text).toBe(
      galaxy.planets.find((p) => p.id === planet.id)!.name,
    );
    const sky = {
      position: [0, 5000, 0] as const,
      target: [0, 0, 0] as const,
      fov: 32,
    };
    expect(Labels.draw(galaxy, parts, sky, "chart").length).toBeGreaterThan(
      Labels.draw(galaxy, parts, sky, "3d").length,
    );
  });
});
