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
    expect(StoredDocuments.map(doc)).toBe(doc);
    expect(
      StoredDocuments.map({ dataset: { ...sampleDataset, items: undefined } }),
    ).toBeNull();
    expect(StoredDocuments.map({})).toBeNull();
    expect(StoredDocuments.map(null)).toBeNull();
  });
});
