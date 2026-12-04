import { describe, expect, test } from "bun:test";

import { MapStats, type FinishedTask } from "@atlas/core";

import { openDatabase } from "../database";
import { BackfillStore } from "./backfill-store";
import type { FinishedRange } from "./finished-queries";
import { StatsServices } from "./stats-service";

// Thursday 2026-12-03, 22:30 UTC, is already Friday in Stockholm. Every row is invented.
const now = () => new Date("2026-12-03T23:30:00Z");
const settings = {
  timeZone: "Europe/Stockholm",
  capacityFile: "/unused",
  backfillUntil: "2026-11-01",
};
const task = (day: string, clientId = "kestrel"): FinishedTask => ({
  day,
  clientId,
  effort: "M",
  value: "high",
});

function withBackfill() {
  const database = openDatabase(":memory:");
  BackfillStore.replace(database, [
    {
      date: "2026-10-30",
      clientId: "kestrel",
      effort: "S",
      businessValue: "medium",
      estimated: 1,
    },
    {
      date: "2026-11-02",
      clientId: "kestrel",
      effort: "S",
      businessValue: "medium",
      estimated: 1,
    },
    {
      date: "2026-10-29",
      clientId: "meridian",
      effort: null,
      businessValue: "low",
      estimated: 1,
    },
  ]);
  return database;
}

describe("StatsServices", () => {
  test("counts backfill before the cutover and the task database from it on", async () => {
    const ranges: FinishedRange[] = [];
    const stats = await StatsServices.read({
      database: withBackfill(),
      settings,
      now,
      readCapacity: () => undefined,
      finished: async (range) => {
        ranges.push(range);
        return {
          recent: [task("2026-12-04"), task("2026-12-03", "halcyon")],
          values: [{ clientId: "kestrel", value: "high", count: 10 }],
        };
      },
    });
    expect(MapStats.parse(stats)).toEqual(stats);
    expect(ranges).toEqual([
      {
        timeZone: "Europe/Stockholm",
        from: "2026-11-01",
        cutover: "2026-11-01",
      },
    ]);
    expect(stats.pilot.xp).toBe(2 + 1 + 30);
    expect(stats.pilot.today).toEqual({ done: 1, xp: 3, ore: 3 });
    expect(stats.pilot.estimatedBefore).toBe("2026-11-01");
    expect(stats.pilot.lastDay).toBeNull();
    expect(stats.asOf).toBe("2026-12-03T23:30:00.000Z");
  });

  test("keeps only the configured clients, and says nothing was estimated without backfill", async () => {
    const stats = await StatsServices.read({
      database: openDatabase(":memory:"),
      settings,
      now,
      clients: ["halcyon"],
      readCapacity: () =>
        '{"date":"2026-12-03","done":3,"valuePoints":6,"effortSum":7,"hours":6,"meetingHours":3}',
      finished: async () => ({
        recent: [task("2026-12-04"), task("2026-12-04", "halcyon")],
        values: [
          { clientId: "kestrel", value: "high", count: 10 },
          { clientId: "halcyon", value: "low", count: 4 },
        ],
      }),
    });
    expect(stats.pilot.xp).toBe(4);
    expect(stats.systems.map((system) => system.clientId)).toEqual(["halcyon"]);
    expect(stats.pilot.estimatedBefore).toBeNull();
    expect(stats.pilot.focus.lastDay).toBe(0.5);
  });

  test("reads only the last 400 days once the cutover is further back", async () => {
    const ranges: FinishedRange[] = [];
    await StatsServices.create({
      database: openDatabase(":memory:"),
      settings: { ...settings, backfillUntil: "2020-01-01" },
      now,
      readCapacity: () => undefined,
      finished: async (range) => {
        ranges.push(range);
        return { recent: [], values: [] };
      },
    }).read();
    expect(ranges[0]?.from).toBe("2025-10-30");
    expect(ranges[0]?.cutover).toBe("2020-01-01");
  });

  test("serves invented stats in place of every source on the invented dataset", async () => {
    const stats = await StatsServices.read({
      database: withBackfill(),
      settings,
      now,
      readCapacity: () => {
        throw new Error("must not read the day log");
      },
      sample: (today, asOf) => ({
        finished: [task(today)],
        xp: 5,
        capacity: [],
        today,
        asOf,
        estimatedBefore: null,
      }),
    });
    expect(stats.pilot).toMatchObject({ xp: 5, today: { done: 1 } });
  });
});
