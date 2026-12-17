import { describe, expect, test } from "bun:test";

import { Retention } from "./retention";

const now = new Date("2026-12-17T12:00:00Z");

describe("snapshots", () => {
  test("a name gives back its time, and other names do not", () => {
    expect(Retention.name(now)).toBe("2026-12-17T12-00-00Z");
    expect(Retention.time("2026-12-17T12-00-00Z")).toEqual(now);
    expect(Retention.time("manual-20261217")).toBeUndefined();
  });

  test("keeps two days of hours, then the newest of each day for 30 days", () => {
    const names = [
      "2026-12-17T11-00-00Z",
      "2026-12-16T01-00-00Z",
      "2026-12-10T23-00-00Z",
      "2026-12-10T08-00-00Z",
      "2026-11-01T23-00-00Z",
      "manual-20261217",
    ];
    expect(Retention.expiredSnapshots(names, now)).toEqual([
      "2026-11-01T23-00-00Z",
      "2026-12-10T08-00-00Z",
    ]);
  });

  test("the newest stays, however old it is", () => {
    const names = ["2026-01-02T00-00-00Z", "2026-01-01T00-00-00Z"];
    expect(Retention.expiredSnapshots(names, now)).toEqual([
      "2026-01-01T00-00-00Z",
    ]);
  });
});

test("off-site days stay 30 days, then the first of each month for a year", () => {
  const days = [
    "2026-12-17",
    "2026-11-20",
    "2026-10-09",
    "2026-10-01",
    "2025-11-01",
    "notes",
  ];
  expect(Retention.expiredDays(days, now)).toEqual([
    "2025-11-01",
    "2026-10-09",
  ]);
});
