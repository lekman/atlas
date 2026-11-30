import { describe, expect, it } from "bun:test";

import type { Dataset } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Renewal } from "./renewal";
import { RockLife } from "./rock-life";

const running = () => {
  const galaxy = GalaxyLayout.build(sampleDataset);
  return {
    galaxy,
    fleet: Fleet.fromDataset(sampleDataset, galaxy),
    rocks: new RockLife(),
  };
};

const apply = (scene: ReturnType<typeof running>, dataset: Dataset) =>
  Renewal.apply(scene, GalaxyLayout.build(dataset), dataset, [], 40);

describe("Renewal", () => {
  it("adds a new task's rock and takes a finished one away, in place", () => {
    const scene = running();
    const [finished, ...rest] = sampleDataset.items;
    const added = {
      ...finished!,
      id: "new-drill",
      title: "Write up the drill",
      state: "todo" as const,
    };
    const next = { ...sampleDataset, items: [...rest, added] };
    expect(apply(scene, next)).not.toBeNull();
    const ids = scene.galaxy.tasks.map((t) => t.id);
    expect(ids).toContain("new-drill");
    expect(ids).not.toContain(finished!.id);
    expect(scene.fleet.galaxy).toBe(scene.galaxy);
    expect(scene.rocks.breaking(41, false).map((t) => t.id)).toEqual([
      finished!.id,
    ]);
  });

  it("sends the ship that worked a finished task on, and leaves the rest", () => {
    const scene = running();
    const next = {
      ...sampleDataset,
      items: sampleDataset.items.filter((i) => i.id !== "operations-page"),
    };
    const happened = apply(scene, next)!;
    expect(happened.map((h) => [h.kind, "ship" in h && h.ship])).toEqual([
      ["departed", "portal"],
    ]);
  });

  it("flies a ship after its task when the task moves to another planet", () => {
    const scene = running();
    const before = scene.fleet.position("tracking", 40)!;
    const next = {
      ...sampleDataset,
      items: sampleDataset.items.map((i) =>
        i.id === "webhooks"
          ? { ...i, clientId: "meridian", workstreamId: "meridian-harness" }
          : i,
      ),
    };
    const happened = apply(scene, next)!;
    expect(happened.map((h) => [h.kind, "ship" in h && h.ship])).toEqual([
      ["departed", "tracking"],
    ]);
    const ship = scene.fleet.ships.get("tracking")!;
    expect(ship.trip!.plan.from).toEqual(before);
    expect(scene.fleet.position("tracking", 40)).toEqual(before);
    expect([ship.home, ship.systemId]).toEqual([
      "meridian-harness",
      "meridian",
    ]);
  });

  it("changes a title in place", () => {
    const scene = running();
    const next = {
      ...sampleDataset,
      items: sampleDataset.items.map((i) =>
        i.id === "cut-over"
          ? { ...i, title: "Rehearse the cut-over twice" }
          : i,
      ),
    };
    expect(apply(scene, next)).toEqual([]);
    expect(scene.fleet.ships.get("schema")!.trip).toBeNull();
    expect(scene.galaxy.tasks.find((t) => t.id === "cut-over")!.name).toBe(
      "Rehearse the cut-over twice",
    );
  });

  it("changes nothing and says so when a workstream changes", () => {
    const scene = running();
    const before = structuredClone(scene.galaxy.tasks);
    const next = {
      ...sampleDataset,
      workstreams: sampleDataset.workstreams.slice(1),
      items: [],
    };
    expect(apply(scene, next)).toBeNull();
    expect(scene.galaxy.tasks).toEqual(before);
  });

  it("leaves done items off the map", () => {
    const done = sampleDataset.items.map((i, n) =>
      n ? i : { ...i, state: "done" as const },
    );
    const open = Renewal.open({ ...sampleDataset, items: done });
    expect(open.items).toHaveLength(sampleDataset.items.length - 1);
    expect(open.items.every((i) => i.state !== "done")).toBe(true);
  });
});
