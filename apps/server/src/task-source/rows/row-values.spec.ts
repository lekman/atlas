import { describe, expect, test } from "bun:test";

import { RowValues } from "./row-values";

describe("RowValues", () => {
  test("present leaves out empty columns", () => {
    expect(RowValues.present({ a: 1, b: null, c: undefined, d: "" })).toEqual({
      a: 1,
      d: "",
    });
  });

  test("tracker reads JSON text and drops what does not match", () => {
    const tracker = {
      system: "github",
      key: "LARCH-12",
      url: "https://example.com/larchwood/issues/12",
    };
    const parsed = RowValues.tracker(JSON.stringify(tracker));
    expect(parsed?.key).toBe("LARCH-12");
    expect(RowValues.tracker("{not json")).toBeUndefined();
    expect(RowValues.tracker({ nothing: true })).toBeUndefined();
  });

  test("time gives ISO 8601, or nothing for a missing or broken time", () => {
    expect(RowValues.time(new Date("2026-10-24T08:40:00Z"))).toBe(
      "2026-10-24T08:40:00.000Z",
    );
    expect(RowValues.time("2026-10-24T08:40:00Z")).toBe(
      "2026-10-24T08:40:00.000Z",
    );
    expect(RowValues.time("not a time")).toBeUndefined();
    expect(RowValues.time(null)).toBeUndefined();
  });

  test("byClaimTime puts timed claims first, earliest first", () => {
    const claims = [
      { itemId: "b", claimedBy: "tracking" },
      { itemId: "a", claimedBy: "tracking", claimedAt: "2026-10-24T10:00:00Z" },
      { itemId: "c", claimedBy: "tracking", claimedAt: "2026-10-24T09:00:00Z" },
      { itemId: "a2", claimedBy: "tracking" },
    ];
    expect(claims.sort(RowValues.byClaimTime).map((c) => c.itemId)).toEqual([
      "c",
      "a",
      "a2",
      "b",
    ]);
  });

  test("history keeps added and moved entries, and a from that is a date", () => {
    expect(
      RowValues.history([
        { item_id: "i", kind: "added", on: "2026-10-20", from: null },
        { item_id: "i", kind: "state", on: "2026-10-21", from: "todo" },
        { item_id: "i", kind: "moved", on: "2026-10-22", from: "2026-10-21" },
        { item_id: "i", kind: "moved", on: "2026-10-23", from: "unscheduled" },
        { item_id: "i", kind: "added", on: "not a day", from: null },
      ]),
    ).toEqual([
      { kind: "added", on: "2026-10-20" },
      { kind: "moved", on: "2026-10-22", from: "2026-10-21" },
      { kind: "moved", on: "2026-10-23" },
    ]);
  });
});
