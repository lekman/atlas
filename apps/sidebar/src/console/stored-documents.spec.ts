import { describe, expect, it } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { StoredDocuments } from "./stored-documents";

describe("StoredDocuments", () => {
  it("reads a sync's time only when it is text", () => {
    expect(StoredDocuments.syncedAt({ syncedAt: "2026-10-19T08:00:00Z" })).toBe(
      "2026-10-19T08:00:00Z",
    );
    expect(StoredDocuments.syncedAt({ syncedAt: 5 })).toBeNull();
    expect(StoredDocuments.syncedAt(null)).toBeNull();
  });

  it("takes any object as the calendar sync's document", () => {
    expect(StoredDocuments.events({ items: [] })).toEqual({ items: [] });
    expect(StoredDocuments.events("events")).toBeNull();
    expect(StoredDocuments.events(null)).toBeNull();
  });

  it("takes a map whose dataset has every list the map draws", () => {
    const doc = { dataset: sampleDataset, systems: { halcyon: "halcyon" } };
    expect(StoredDocuments.map(doc)).toEqual({
      ...doc,
      stats: null,
      day: null,
    });
    expect(
      StoredDocuments.map({ dataset: { ...sampleDataset, items: undefined } }),
    ).toBeNull();
    expect(StoredDocuments.map({})).toBeNull();
    expect(StoredDocuments.map(null)).toBeNull();
  });

  it("keeps the map's stats when the cards can draw them, and drops them to null otherwise", () => {
    const stats = {
      asOf: "2026-10-19T09:30:00Z",
      pilot: {
        level: 2,
        xp: 150,
        levelFloor: 100,
        levelCeiling: 300,
        today: { done: 1, xp: 10, ore: 3 },
        week: { done: 3, xp: 40, ore: 12 },
        streak: 1,
        lastDay: null,
        yield: { lastDay: null, average30: null },
        focus: { lastDay: null, average30: null },
        estimatedBefore: null,
      },
      systems: [],
    };
    const map = (value: unknown) =>
      StoredDocuments.map({ dataset: sampleDataset, stats: value });
    expect(map(stats)?.stats).toBe(stats);
    expect(map({ asOf: stats.asOf, pilot: { level: 2 } })?.dataset).toBe(
      sampleDataset,
    );
    expect(map({ asOf: stats.asOf, pilot: { level: 2 } })?.stats).toBeNull();
    expect(map(undefined)?.stats).toBeNull();
  });
});
