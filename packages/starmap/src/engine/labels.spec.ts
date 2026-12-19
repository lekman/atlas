// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { STAR_RADIUS } from "../types";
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

  it("names every system from afar, above its star, with the real term underneath", () => {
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
    for (const l of labels) {
      const star = galaxy.systems.find((s) => s.id === l.id)!.position;
      expect(l.position[1] - star[1]).toBeGreaterThan(STAR_RADIUS);
    }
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

  it("puts the name a ship chose under its agent's", () => {
    const [first, ...rest] = sampleDataset.agents;
    const fleet = Fleet.fromDataset(
      {
        ...sampleDataset,
        agents: sampleDataset.agents.map((a) =>
          a === first ? { ...a, shipName: "Measure Twice" } : a,
        ),
      },
      galaxy,
    );
    const ships = Draw.ships(fleet, galaxy, 0, false);
    const sky = {
      position: [0, 5000, 0] as const,
      target: [0, 0, 0] as const,
      fov: 32,
    };
    const labels = Labels.draw(galaxy, { ...parts, ships }, sky, "chart");
    const of = (id: string) => labels.find((l) => l.id === id);
    expect(of(first!.id)).toMatchObject({
      text: first!.name,
      detail: "Measure Twice",
    });
    expect(of(rest[0]!.id)).toMatchObject({
      text: rest[0]!.name,
      detail: "ship · agent",
    });
  });

  it("shows a task's label only close up, and never in the Chart view", () => {
    expect(Labels.fade(1e9, null)).toBe(0);
    const task = parts.tasks[0]!;
    const near = {
      position: [
        task.position[0] + 10,
        task.position[1],
        task.position[2],
      ] as const,
      target: task.position,
      fov: 50,
    };
    const far = {
      position: [
        task.position[0] + 120,
        task.position[1],
        task.position[2],
      ] as const,
      target: task.position,
      fov: 50,
    };
    const named = (camera: typeof near, view: "3d" | "chart") =>
      Labels.draw(galaxy, parts, camera, view).some((l) => l.id === task.id);
    expect(named(near, "3d")).toBe(true);
    expect(named(far, "3d")).toBe(false);
    expect(named(near, "chart")).toBe(false);
  });
});
