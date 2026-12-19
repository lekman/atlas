// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { GalaxyLayout } from "../layout";
import { ROCK_TIMES, RockLife } from "./rock-life";

const fresh = () => GalaxyLayout.build(sampleDataset);
const sizeOf = (draws: { id: string; size: number }[], id: string) =>
  draws.find((d) => d.id === id)?.size;

describe("RockLife", () => {
  it("grows a new rock in over a second at its place", () => {
    const galaxy = fresh();
    const [first, ...rest] = galaxy.tasks;
    galaxy.tasks = rest;
    const life = new RockLife();
    life.arrive(galaxy, [first!, ...rest], 10);
    expect(galaxy.tasks.map((t) => t.id)).toContain(first!.id);
    expect(life.scale(first!.id, 10, false)).toBeLessThan(0.05);
    const half = life.scale(first!.id, 10 + ROCK_TIMES.grow / 2, false);
    expect(half).toBeGreaterThan(0.3);
    expect(half).toBeLessThan(0.7);
    expect(life.scale(first!.id, 10 + ROCK_TIMES.grow, false)).toBe(1);
    expect(life.scale(rest[0]!.id, 10, false)).toBe(1);
    const draws = life.draw(galaxy, 10, false);
    expect(draws[0]!.position).toEqual(GalaxyLayout.taskAt(galaxy, first!, 10));
  });

  it("shows a new rock whole at once under reduced motion", () => {
    const galaxy = fresh();
    const [first, ...rest] = galaxy.tasks;
    galaxy.tasks = rest;
    const life = new RockLife();
    life.arrive(galaxy, [first!, ...rest], 10);
    expect(sizeOf(life.draw(galaxy, 10, true), first!.id)).toBe(first!.size);
  });

  it("breaks a finished rock up over two seconds, then removes it", () => {
    const galaxy = fresh();
    const [gone, ...kept] = galaxy.tasks;
    const life = new RockLife();
    life.arrive(galaxy, kept, 5);
    expect(galaxy.tasks.map((t) => t.id)).toContain(gone!.id);
    life.depart(galaxy, new Set(kept.map((t) => t.id)), 5);
    expect(galaxy.tasks.map((t) => t.id)).not.toContain(gone!.id);
    const shrinking = sizeOf(life.draw(galaxy, 6, false), gone!.id)!;
    expect(shrinking).toBeLessThan(gone!.size);
    expect(shrinking).toBeGreaterThan(0);
    expect(life.breaking(6, false).map((t) => t.id)).toEqual([gone!.id]);
    expect(
      sizeOf(life.draw(galaxy, 5 + ROCK_TIMES.fade, false), gone!.id),
    ).toBe(undefined);
  });

  it("removes a finished rock at once under reduced motion", () => {
    const galaxy = fresh();
    const [gone, ...kept] = galaxy.tasks;
    const life = new RockLife();
    life.depart(galaxy, new Set(kept.map((t) => t.id)), 5);
    expect(sizeOf(life.draw(galaxy, 5, true), gone!.id)).toBe(undefined);
  });

  it("renames a rock in place, without growing it again", () => {
    const galaxy = fresh();
    const next = galaxy.tasks.map((t, i) =>
      i ? t : { ...t, name: "Rehearse the second cut-over" },
    );
    const life = new RockLife();
    life.arrive(galaxy, next, 3);
    life.depart(galaxy, new Set(next.map((t) => t.id)), 3);
    expect(galaxy.tasks[0]!.name).toBe("Rehearse the second cut-over");
    expect(life.scale(galaxy.tasks[0]!.id, 3, false)).toBe(1);
  });

  it("grows a rock again where it moved to another planet", () => {
    const galaxy = fresh();
    const next = galaxy.tasks.map((t, i) => (i ? t : { ...t, planetId: null }));
    const life = new RockLife();
    life.arrive(galaxy, next, 3);
    expect(life.scale(next[0]!.id, 3, false)).toBeLessThan(0.05);
  });
});
