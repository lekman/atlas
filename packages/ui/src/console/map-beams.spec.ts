import { describe, expect, it, mock } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import type { WaitingItem } from "../sidebar/waiting/model";
import { MapBeamRows, type MapBeamSource } from "./map-beams";

const source = (
  rows: MapBeamSource["rows"],
  answer = mock(async () => true),
): MapBeamSource => ({
  rows,
  operator: "you",
  systemName: (client) => ({ halcyon: "Halcyon Labs" })[client] ?? client,
  pending: null,
  failed: null,
  answer,
  copy: mock(async () => true),
  now: new Date("2026-11-30T12:00:00Z"),
});
const atlas: WaitingItem = {
  kind: "atlas",
  id: "q-alarms",
  worker: "release",
  ask: "Page the on-call team tonight?",
  customer: "halcyon",
  since: "2026-11-30T11:48:00Z",
};
const herdr: WaitingItem = {
  kind: "herdr",
  id: "laptop/2",
  worker: "Depot planner",
  ask: "Done: two items for you",
  herdr: {
    address: "laptop/2",
    mode: "holding",
    items: ["Approve the queue", "Name the owner"],
  },
};

describe("MapBeamRows", () => {
  it("finds the ship by the agent's id or name in address form, and none for an unknown asker", () => {
    expect(MapBeamRows.shipOf("release", sampleDataset)).toBe("release");
    expect(MapBeamRows.shipOf("Tracker Sync", sampleDataset)).toBe(
      "tracker-sync",
    );
    expect(MapBeamRows.shipOf("Depot planner", sampleDataset)).toBeNull();
    expect(MapBeamRows.shipOf(undefined, sampleDataset)).toBeNull();
  });

  it("makes an Atlas question a beam on its ship, holding while the agent waits", () => {
    const beam = MapBeamRows.beam(
      { item: atlas, client: "halcyon" },
      sampleDataset,
      source([]),
    );
    expect(beam).toMatchObject({
      key: "ask:atlas:q-alarms",
      ship: "release",
      asker: "Release",
      system: "Halcyon Labs",
      holding: true,
      question: "Page the on-call team tonight?",
      answerable: true,
    });
    expect(beam.task).toBeTruthy();
    expect(beam.options.length).toBeGreaterThan(0);
  });

  it("makes a Herdr holding pattern a beam with its steps and no ship", () => {
    const beam = MapBeamRows.beam(
      { item: herdr, client: null },
      sampleDataset,
      source([]),
    );
    expect(beam).toMatchObject({
      ship: null,
      system: "Other",
      holding: true,
      steps: ["Approve the queue", "Name the owner"],
    });
    expect(beam.note).toContain("laptop/2");
  });

  it("answers a permission prompt only by Approve or Reject", () => {
    const permission = {
      ...herdr,
      options: [{ label: "Approve" }, { label: "Reject" }],
      herdr: { address: "laptop/3", mode: "permission" as const },
    };
    const beam = MapBeamRows.beam(
      { item: permission, client: null },
      sampleDataset,
      source([]),
    );
    expect(beam).toMatchObject({
      answerable: true,
      decision: true,
      options: ["Approve", "Reject"],
    });
    expect(beam.note).toContain("laptop/3");
  });

  it("cannot answer a question of several parts from the Map", () => {
    const parts = {
      ...atlas,
      parts: [
        { question: "One?", options: [] },
        { question: "Two?", options: [] },
      ],
    };
    for (const item of [parts])
      expect(
        MapBeamRows.beam({ item, client: null }, sampleDataset, source([]))
          .answerable,
      ).toBe(false);
  });

  it("sends a ready answer as its choice and other words as text", () => {
    const item = {
      ...atlas,
      options: [{ label: "Tonight" }, { label: "Tomorrow" }],
    };
    expect(MapBeamRows.answerOf(item, "Tonight", "you")).toEqual({
      choice: "Tonight",
    });
    expect(MapBeamRows.answerOf(item, "At nine", "you")).toEqual({
      text: "At nine",
    });
  });

  it("answers through the console's own call, and refuses a beam that left", async () => {
    const answer = mock(async () => true);
    const feed = MapBeamRows.feed(
      source([{ item: atlas, client: "halcyon" }], answer),
      sampleDataset,
    );
    expect(feed.beams).toHaveLength(1);
    expect(await feed.onSend("ask:atlas:q-alarms", "Yes, once")).toBe(true);
    expect(answer).toHaveBeenCalledWith(atlas, { choice: "Yes, once" });
    expect(await feed.onSend("ask:atlas:gone", "Yes")).toBe(false);
    expect(await feed.onCopy("ask:atlas:q-alarms")).toBe(true);
  });

  it("says the feed is complete only when the console says every source answered", () => {
    const rows = [{ item: atlas, client: "halcyon" }];
    expect(MapBeamRows.feed(source(rows), sampleDataset).complete).toBe(
      undefined,
    );
    expect(
      MapBeamRows.feed({ ...source(rows), complete: true }, sampleDataset)
        .complete,
    ).toBe(true);
  });
});
