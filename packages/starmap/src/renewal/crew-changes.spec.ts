// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { AgentStatus, AtlasEvent } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { CrewChanges } from "./crew-changes";

const setup = () => {
  const galaxy = GalaxyLayout.build(sampleDataset);
  const fleet = Fleet.fromDataset(sampleDataset, galaxy);
  return { galaxy, fleet, onMap: new Set(galaxy.tasks.map((t) => t.id)) };
};

/** The sample reading with one agent's work, and optionally its status, changed. */
const reading = (id: string, workingOn: string[], status?: AgentStatus) => ({
  ...sampleDataset,
  agents: sampleDataset.agents.map((a) =>
    a.id === id ? { ...a, workingOn, status: status ?? a.status } : a,
  ),
});

describe("CrewChanges", () => {
  it("flies a ship whose task changed to the new rock, and mines it on arrival", () => {
    const { fleet, onMap } = setup();
    const happened = CrewChanges.apply(
      fleet,
      reading("portal", ["weekend-drill"]),
      [],
      onMap,
      20,
    );
    expect(happened).toEqual([
      expect.objectContaining({ kind: "departed", ship: "portal" }),
    ]);
    const ship = fleet.ships.get("portal")!;
    expect(ship.target).toEqual({ kind: "task", id: "weekend-drill" });
    expect(ship.mode).toBe("transit");
    const arrived = fleet.step(20 + ship.trip!.plan.duration + 0.01);
    expect(arrived.map((h) => h.kind)).toEqual(["arrived"]);
    expect(ship.mode).toBe("working");
  });

  it("flies a ship with no task left home to its parking place", () => {
    const { fleet, onMap } = setup();
    const ship = fleet.ships.get("portal")!;
    CrewChanges.apply(fleet, reading("portal", []), [], onMap, 20);
    expect(ship.target).toEqual({ kind: "planet", id: ship.home! });
    expect(ship.trip).not.toBeNull();
  });

  it("starts the trip from where the ship is, so it flies and never jumps", () => {
    const { fleet, onMap } = setup();
    const before = fleet.position("portal", 20)!;
    CrewChanges.apply(
      fleet,
      reading("portal", ["weekend-drill"]),
      [],
      onMap,
      20,
    );
    expect(fleet.position("portal", 20)).toEqual(before);
  });

  it("holds a waiting ship where it is, until its rock goes", () => {
    const { fleet, onMap } = setup();
    const ship = fleet.ships.get("portal")!;
    const waits = reading("portal", ["weekend-drill"], "waiting");
    const event: AtlasEvent = {
      type: "status-change",
      agentId: "portal",
      to: "waiting",
      text: "Waiting",
    };
    const first = CrewChanges.apply(fleet, waits, [event], onMap, 20);
    expect(first.map((h) => h.kind)).toEqual(["needs"]);
    expect(ship.target).toEqual({ kind: "task", id: "operations-page" });
    onMap.delete("operations-page");
    const happened = CrewChanges.apply(fleet, waits, [], onMap, 30);
    expect(happened.map((h) => h.kind)).toEqual(["departed"]);
    expect(ship.target).toEqual({ kind: "planet", id: ship.home! });
  });

  it("applies a status change with the new work as one trip", () => {
    const { fleet, onMap } = setup();
    const event: AtlasEvent = {
      type: "status-change",
      agentId: "test-runner",
      to: "running",
      text: "Running",
    };
    const happened = CrewChanges.apply(
      fleet,
      reading("test-runner", ["weekend-drill"], "running"),
      [event],
      onMap,
      20,
    );
    expect(happened.map((h) => h.kind)).toEqual(["departed"]);
    expect(fleet.ships.get("test-runner")!.target).toEqual({
      kind: "task",
      id: "weekend-drill",
    });
  });

  it("moves a ship's home to its new task's planet, in a free slot", () => {
    const { galaxy, fleet } = setup();
    const ship = fleet.ships.get("portal")!;
    const elsewhere = galaxy.tasks.find(
      (t) => t.planetId && t.planetId !== ship.home,
    )!;
    ship.workingOn = [elsewhere.id];
    expect(CrewChanges.rehome(fleet, ship)).toBe(true);
    expect(ship.home).toBe(elsewhere.planetId);
    const neighbours = [...fleet.ships.values()].filter(
      (s) => s !== ship && s.home === ship.home,
    );
    expect(neighbours.map((s) => s.slot)).not.toContain(ship.slot);
  });

  it("keeps a waiting ship's home and slot when it gets work elsewhere, so it never jumps", () => {
    const { fleet, onMap } = setup();
    const ship = fleet.ships.get("split")!;
    expect(ship.slot).toBe(1);
    const home = ship.home;
    const before = fleet.position("split", 20)!;
    const happened = CrewChanges.apply(
      fleet,
      reading("split", ["renew-insurance"]),
      [],
      onMap,
      20,
    );
    expect(happened).toEqual([]);
    expect(ship.workingOn).toEqual(["renew-insurance"]);
    expect([ship.home, ship.slot, ship.trip]).toEqual([home, 1, null]);
    expect(fleet.position("split", 20)).toEqual(before);
  });

  it("sends a launched craft the reading does not list away from a rock that went", () => {
    const { fleet, onMap } = setup();
    fleet.apply(
      {
        type: "agent-launched",
        agentId: "drill-helper",
        parentId: "portal",
        name: "Drill helper",
        workingOn: ["operations-page"],
        text: "Launched",
      },
      0,
    );
    const craft = fleet.ships.get("drill-helper")!;
    expect(craft.target).toEqual({ kind: "task", id: "operations-page" });
    onMap.delete("operations-page");
    const happened = CrewChanges.apply(fleet, sampleDataset, [], onMap, 20);
    expect(happened.map((h) => "ship" in h && h.ship)).toContain(
      "drill-helper",
    );
    expect(craft.workingOn).toEqual([]);
    expect(craft.target.kind).toBe("planet");
  });
});
