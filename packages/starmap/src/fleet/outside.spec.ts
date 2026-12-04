import { describe, expect, it } from "bun:test";

import type { AtlasEvent } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { GalaxyLayout } from "../layout";
import { FleetEvents } from "./events";
import { Fleet } from "./fleet";
import { OutsideEvents } from "./outside";

const galaxy = GalaxyLayout.build(sampleDataset);

/** A GitHub signal on Halcyon Labs, as the server sends it. */
const signal = (
  recordIds: string[],
  client: string | null = "halcyon",
  source: "github" | "claude" | "atlas" = "github",
): AtlasEvent => ({
  type: "signal",
  source,
  key: `github:halcyon-labs/portal:pr:12:${recordIds.join(",")}`,
  kind: "pr",
  event: "checks_passed",
  repository: "halcyon-labs/portal",
  number: 12,
  client,
  url: "https://example.com/pull/12",
  recordIds,
  at: "2026-11-30T12:00:00Z",
  text: "Pull request 12: checks passed",
});

describe("OutsideEvents", () => {
  it("lands a signal on the first task it names that is on the map", () => {
    const [happened] = OutsideEvents.apply(
      galaxy,
      signal(["not-on-the-map", "database-tests", "cut-over"]),
    );
    expect(happened).toEqual({
      kind: "inbound",
      target: { kind: "task", id: "database-tests" },
      systems: ["halcyon"],
      source: "github",
      text: "Pull request 12: checks passed",
      key: "github:halcyon-labs/portal:pr:12:not-on-the-map,database-tests,cut-over",
    });
  });

  it("lands a signal that names no task on its client's star", () => {
    const [happened] = OutsideEvents.apply(galaxy, signal([]));
    expect(happened).toMatchObject({
      target: { kind: "system", id: "halcyon" },
      systems: ["halcyon"],
    });
  });

  it("draws nothing for an event that concerns nothing on the map", () => {
    expect(OutsideEvents.apply(galaxy, signal([], null))).toEqual([]);
    expect(OutsideEvents.apply(galaxy, signal(["nowhere"], "nobody"))).toEqual(
      [],
    );
  });

  it("leaves Atlas's own signals alone: a usage limit, an idle agent, a question", () => {
    expect(
      OutsideEvents.apply(galaxy, signal([], "halcyon", "claude")),
    ).toEqual([]);
    expect(OutsideEvents.apply(galaxy, signal([], "halcyon", "atlas"))).toEqual(
      [],
    );
  });

  it("lands an external event on its task, keyed by its source, task and text", () => {
    const event: AtlasEvent = {
      type: "external",
      source: "calendar",
      recordId: "weekend-drill",
      text: "Drill window booked",
    };
    expect(OutsideEvents.apply(galaxy, event)).toEqual([
      {
        kind: "inbound",
        target: { kind: "task", id: "weekend-drill" },
        systems: ["halcyon"],
        source: "calendar",
        text: "Drill window booked",
        key: "calendar:weekend-drill:Drill window booked",
      },
    ]);
    expect(OutsideEvents.apply(galaxy, { ...event, recordId: "gone" })).toEqual(
      [],
    );
  });

  it("is what the fleet does with an outside event, and other events pass it by", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    expect(FleetEvents.apply(fleet, signal([]), 0)[0]?.kind).toBe("inbound");
    expect(
      OutsideEvents.apply(galaxy, {
        type: "agent-message",
        from: "a",
        to: "b",
        text: "x",
      }),
    ).toEqual([]);
  });
});
