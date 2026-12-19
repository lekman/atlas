// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Draw } from "./draw";

const galaxy = GalaxyLayout.build(sampleDataset);

describe("Draw", () => {
  it("draws every ship and task, and stops the clock under reduced motion", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    expect(Draw.ships(fleet, galaxy, 50, false)).toHaveLength(fleet.ships.size);
    expect(Draw.tasks(galaxy, 50, false)).toHaveLength(galaxy.tasks.length);
    expect(Draw.clock(50, true)).toBe(0);
    expect(Draw.tasks(galaxy, 50, true)).toEqual(Draw.tasks(galaxy, 0, false));
    expect(Draw.planets(galaxy, 50, false)).toHaveLength(galaxy.planets.length);
    expect(Draw.planets(galaxy, 50, true)).toEqual(
      Draw.planets(galaxy, 0, false),
    );
  });

  it("points a working ship's laser at the rock it mines, and no other ship's", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ships = Draw.ships(fleet, galaxy, 0, false);
    expect(ships.some((s) => s.laser)).toBe(true);
    for (const ship of ships) {
      expect(ship.laser !== null).toBe(ship.mode === "working");
      expect(ship.rock !== null).toBe(ship.mode === "working");
      const target = fleet.ships.get(ship.id)!.target;
      if (ship.rock && target.kind === "task")
        expect(ship.rock.id).toBe(target.id);
    }
  });

  it("fades a beam in, holds it, and fades it out with its pulse across", () => {
    expect(Draw.beam(0)).toEqual({
      opacity: 0,
      pulse: 0,
      pulseOpacity: 1,
      stream: 0,
      still: false,
    });
    expect(Draw.beam(2).opacity).toBeCloseTo(0.9, 6);
    expect(Draw.beam(4).pulse).toBe(1);
    expect(Draw.beam(7).opacity).toBe(0);
    expect(Draw.beam(1, true)).toEqual(Draw.beam(3, true));
    expect(Draw.beam(1, true).pulseOpacity).toBe(0);
  });

  it("settles a long-lived beam to a fainter light with packets streaming, until its life ends", () => {
    const life = 300;
    expect(Draw.beam(2, false, life).opacity).toBeCloseTo(0.9, 6);
    expect(Draw.beam(60, false, life).opacity).toBeCloseTo(0.55, 6);
    expect(Draw.beam(60, false, life).stream).toBe(1);
    expect(Draw.beam(life, false, life)).toMatchObject({
      opacity: 0,
      stream: 0,
    });
    expect(Draw.beam(60, true, life)).toMatchObject({
      still: true,
      stream: 0.7,
    });
    expect(Draw.beam(2).stream).toBe(0);
  });

  it("shows a ship in flight as parked at its target under reduced motion", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship = [...fleet.ships.values()][0]!;
    fleet.apply(
      {
        type: "status-change",
        agentId: ship.id,
        to: ship.status === "watching" ? "idle" : "watching",
        text: "x",
      },
      0,
    );
    const drawn = Draw.ships(fleet, galaxy, 1, true).find(
      (s) => s.id === ship.id,
    )!;
    expect(drawn.mode).toBe("parked");
  });

  it("keeps a craft with no work beside its parent, and in its parent's system", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const parent = [...fleet.ships.values()][0]!;
    fleet.apply(
      {
        type: "agent-launched",
        agentId: "craft",
        parentId: parent.id,
        name: "Probe",
        text: "x",
      },
      0,
    );
    const elsewhere = galaxy.systems.find((s) => s.id !== parent.systemId)!.id;
    parent.systemId = elsewhere;
    const drawn = Draw.ships(fleet, galaxy, 1, true);
    const at = drawn.find((s) => s.id === parent.id)!.position;
    const craft = drawn.find((s) => s.id === "craft")!;
    expect(craft.position).toEqual([at[0] + 3, at[1] + 1, at[2] + 3]);
    expect(craft.systemId).toBe(elsewhere);
  });
});
