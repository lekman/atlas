import { describe, expect, it } from "bun:test";

import { sampleDataset, sampleScript } from "@atlas/fixtures";

import { GalaxyLayout } from "../layout";
import { Fleet } from "./fleet";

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
});
