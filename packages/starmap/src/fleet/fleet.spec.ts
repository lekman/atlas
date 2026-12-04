import { describe, expect, it } from "bun:test";

import { sampleDataset, sampleScript } from "@atlas/fixtures";

import { GalaxyLayout } from "../layout";
import { Fleet } from "./fleet";
import { ShipPlaces } from "./places";

const galaxy = GalaxyLayout.build(sampleDataset);
const someAgent = sampleDataset.agents[0]!;
const otherAgent = sampleDataset.agents[1]!;

describe("Fleet", () => {
  it("starts every ship where its status puts it", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    expect(fleet.ships.size).toBe(sampleDataset.agents.length);
    for (const ship of fleet.ships.values()) {
      expect(ship.trip).toBeNull();
      expect(fleet.position(ship.id, 0)?.every(Number.isFinite)).toBe(true);
    }
  });

  it("knows each ship's kind of worker from its agent and account", () => {
    const marked = {
      ...sampleDataset,
      agents: sampleDataset.agents.map((a) =>
        a.id === "invoices" ? { ...a, commander: true } : a,
      ),
    };
    const fleet = Fleet.fromDataset(marked, galaxy);
    expect(fleet.ships.get("invoices")?.kind).toBe("commander");
    expect(fleet.ships.get("tracker-sync")?.kind).toBe("script");
    expect(fleet.ships.get("release")?.kind).toBe("agent");
  });

  it("draws a message as a tight beam between two ships", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const happened = fleet.apply(
      {
        type: "agent-message",
        from: someAgent.id,
        to: otherAgent.id,
        text: "Hold the release",
      },
      0,
    );
    expect(happened[0]).toMatchObject({
      kind: "beam",
      from: someAgent.id,
      to: otherAgent.id,
    });
  });

  it("sends a ship home when idle, and to work when running, arriving after the trip", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship =
      [...fleet.ships.values()].find(
        (s) => s.workingOn.length && s.status === "running",
      ) ?? [...fleet.ships.values()][0]!;
    const home = fleet.apply(
      { type: "status-change", agentId: ship.id, to: "idle", text: "Done" },
      0,
    );
    expect(home[0]?.kind).toBe("departed");
    expect(ship.mode).toBe("transit");
    const duration = ship.trip!.plan.duration;
    expect(fleet.step(duration - 1)).toEqual([]);
    expect(fleet.step(duration)[0]).toMatchObject({
      kind: "arrived",
      ship: ship.id,
    });
    expect(ship.mode).toBe("parked");
  });

  it("marks a ship waiting on the reader, and blocked, without moving it", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship = [...fleet.ships.values()][0]!;
    expect(
      fleet.apply(
        {
          type: "status-change",
          agentId: ship.id,
          to: "waiting",
          text: "Which day?",
        },
        0,
      )[0]?.kind,
    ).toBe("needs");
    expect(ship.mode).toBe("waiting");
    expect(
      fleet.apply(
        {
          type: "status-change",
          agentId: ship.id,
          to: "error",
          text: "Failed",
        },
        1,
      )[0]?.kind,
    ).toBe("blocked");
    expect(ship.mode).toBe("blocked");
  });

  it("launches a craft by its parent and takes it back", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const launched = fleet.apply(
      {
        type: "agent-launched",
        agentId: "craft-1",
        parentId: someAgent.id,
        name: "Scout",
        text: "Looking",
      },
      0,
    );
    expect(launched[0]).toMatchObject({
      kind: "launched",
      ship: "craft-1",
      parent: someAgent.id,
    });
    expect(fleet.ships.has("craft-1")).toBe(true);
    expect(
      fleet.apply(
        { type: "agent-returned", agentId: "craft-1", text: "Found it" },
        5,
      )[0]?.kind,
    ).toBe("returned");
    expect(fleet.ships.has("craft-1")).toBe(false);
  });

  it("plays the scripted day without losing a ship's position", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    let now = 0;
    for (const step of sampleScript) {
      now += 10;
      if (step.type !== "reset") fleet.apply(step, now);
      fleet.step(now);
      for (const ship of fleet.ships.values())
        expect(fleet.position(ship.id, now)?.every(Number.isFinite)).toBe(true);
    }
    expect(fleet.ships.size).toBeGreaterThan(0);
  });

  it("keeps an unassigned craft beside its parent, even in flight", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const parent = [...fleet.ships.values()][0]!;
    fleet.apply(
      {
        type: "agent-launched",
        agentId: "craft-2",
        parentId: parent.id,
        name: "Scout",
        text: "Looking",
      },
      0,
    );
    fleet.apply(
      {
        type: "status-change",
        agentId: parent.id,
        to: parent.status === "idle" ? "watching" : "idle",
        text: "Moving",
      },
      0,
    );
    const mid = (parent.trip?.plan.duration ?? 20) / 2;
    const at = fleet.position(parent.id, mid)!;
    const craft = fleet.position("craft-2", mid)!;
    expect(Math.hypot(craft[0] - at[0], craft[2] - at[2])).toBeLessThan(10);
  });

  it("keeps a trip under way when the same status repeats", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship =
      [...fleet.ships.values()].find((s) => s.status !== "idle") ??
      [...fleet.ships.values()][0]!;
    fleet.apply(
      { type: "status-change", agentId: ship.id, to: "watching", text: "Out" },
      0,
    );
    const started = ship.trip?.startedAt;
    expect(
      fleet.apply(
        {
          type: "status-change",
          agentId: ship.id,
          to: "watching",
          text: "Still out",
        },
        5,
      ),
    ).toEqual([]);
    expect(ship.trip?.startedAt).toBe(started);
  });

  it("parks a new ship in a free slot", () => {
    const fleet = new Fleet(galaxy);
    const system = galaxy.planets[0]!.systemId;
    fleet.add("a", "A", system, "idle", []);
    fleet.add("b", "B", system, "idle", []);
    fleet.add("c", "C", system, "idle", []);
    fleet.ships.delete("b");
    expect(fleet.add("d", "D", system, "idle", []).slot).toBe(1);
  });

  it("takes a ship's system with it when it flies home to another system's planet", () => {
    const fleet = new Fleet(galaxy);
    const planet = galaxy.planets[0]!;
    const elsewhere =
      galaxy.systems.find((s) => s.id !== planet.systemId)?.id ?? "elsewhere";
    const ship = fleet.add("e", "E", elsewhere, "running", []);
    fleet.send(ship, { kind: "planet", id: planet.id }, 0);
    expect(ship.systemId).toBe(planet.systemId);
  });

  it("keeps a following craft beside its parent through its own status, and in its parent's system", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const parent = [...fleet.ships.values()][0]!;
    fleet.apply(
      {
        type: "agent-launched",
        agentId: "craft-3",
        parentId: parent.id,
        name: "Scout",
        text: "Looking",
      },
      0,
    );
    const craft = fleet.ships.get("craft-3")!;
    expect(
      fleet.apply(
        {
          type: "status-change",
          agentId: "craft-3",
          to: "watching",
          text: "Watching",
        },
        1,
      ),
    ).toEqual([]);
    expect(craft.trip).toBeNull();
    const elsewhere = galaxy.systems.find((s) => s.id !== parent.systemId)?.id;
    if (elsewhere) {
      parent.systemId = elsewhere;
      expect(ShipPlaces.systemOf(fleet.ships, craft)).toBe(elsewhere);
      const beam = fleet.apply(
        { type: "agent-message", from: "craft-3", to: parent.id, text: "Back" },
        2,
      )[0];
      expect(beam && beam.kind === "beam" ? beam.systems : []).toEqual([
        elsewhere,
      ]);
    }
  });

  it("launches and returns a following craft in its parent's current system", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const parent = [...fleet.ships.values()][0]!;
    fleet.apply(
      {
        type: "agent-launched",
        agentId: "craft-4",
        parentId: parent.id,
        name: "Scout",
        text: "Looking",
      },
      0,
    );
    const elsewhere = galaxy.systems.find((s) => s.id !== parent.systemId)?.id;
    if (!elsewhere) return;
    parent.systemId = elsewhere;
    const launched = fleet.apply(
      {
        type: "agent-launched",
        agentId: "craft-5",
        parentId: "craft-4",
        name: "Probe",
        text: "Looking",
      },
      1,
    )[0];
    expect(launched && "systems" in launched ? launched.systems : []).toEqual([
      elsewhere,
    ]);
    const returned = fleet.apply(
      { type: "agent-returned", agentId: "craft-4", text: "Done" },
      2,
    )[0];
    expect(returned && "systems" in returned ? returned.systems : []).toEqual([
      elsewhere,
    ]);
  });
});
