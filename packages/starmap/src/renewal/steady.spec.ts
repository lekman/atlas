// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Steady } from "./steady";

const setup = () => {
  const galaxy = GalaxyLayout.build(sampleDataset);
  return { galaxy, fleet: Fleet.fromDataset(sampleDataset, galaxy) };
};

describe("Steady", () => {
  it("says where every ship is", () => {
    const { fleet } = setup();
    const places = Steady.places(fleet, 10);
    expect(places.size).toBe(fleet.ships.size);
    expect(places.get("portal")).toEqual(fleet.position("portal", 10));
  });

  it("keeps the old place of a task that moves for the ship aimed at it, and only that ship", () => {
    const { galaxy, fleet } = setup();
    const old = galaxy.tasks.find((t) => t.id === "operations-page")!;
    const next = galaxy.tasks.map((t) =>
      t.id === "operations-page" ? { ...t, planetId: null } : t,
    );
    Steady.pin(fleet, next);
    const ship = fleet.ships.get("portal")!;
    expect(ship.target.place).toBe(old);
    expect(fleet.ships.get("schema")!.target.place).toBeUndefined();
    Steady.release(ship);
    expect(ship.target).toEqual({ kind: "task", id: "operations-page" });
  });

  it("leaves a ship alone when its task only changes its title", () => {
    const { galaxy, fleet } = setup();
    Steady.pin(
      fleet,
      galaxy.tasks.map((t) => ({ ...t, name: "Renamed" })),
    );
    expect(
      [...fleet.ships.values()].every((s) => s.target.place === undefined),
    ).toBe(true);
  });

  it("starts a new trip from where the ship was", () => {
    const { galaxy, fleet } = setup();
    const ship = fleet.ships.get("portal")!;
    const task = galaxy.tasks.find((t) => t.id === "weekend-drill")!;
    fleet.send(ship, { kind: "task", id: task.id }, 5);
    Steady.replan(fleet, ship, [1, 2, 3]);
    expect(ship.trip!.plan.from).toEqual([1, 2, 3]);
    expect(ship.trip!.startedAt).toBe(5);
  });
});
