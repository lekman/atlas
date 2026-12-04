import { describe, expect, test } from "bun:test";

import { MapStats, MapStatsBuilder } from "@atlas/core";

import { sampleToday } from "./day-plan";
import { sampleMapStats, SampleStats } from "./stats";

const invented = new Set(["halcyon", "kestrel", "larchwood"]);

describe("SampleStats", () => {
  test("gives stats that match the schema, with a streak, systems and a day log", () => {
    expect(MapStats.parse(sampleMapStats)).toEqual(sampleMapStats);
    expect(sampleMapStats.pilot.level).toBeGreaterThan(1);
    expect(sampleMapStats.pilot.streak).toBeGreaterThan(5);
    expect(sampleMapStats.pilot.today.done).toBe(2);
    expect(sampleMapStats.pilot.lastDay?.date).toBe("2026-10-16");
    expect(sampleMapStats.pilot.yield.average30).not.toBeNull();
    expect(sampleMapStats.systems.length).toBe(3);
  });

  test("names only invented clients, and moves with the day it counts from", () => {
    const tasks = SampleStats.finished("2026-12-03");
    expect(tasks.every((task) => invented.has(task.clientId))).toBe(true);
    expect(tasks.some((task) => task.day === "2026-12-03")).toBe(true);
    const stats = MapStatsBuilder.build(
      SampleStats.input("2026-12-03", "2026-12-03T09:00:00.000Z"),
    );
    expect(stats.pilot.lastDay?.date).toBe("2026-12-02");
  });

  test("leaves a weekend without tasks on the day itself", () => {
    const saturday = SampleStats.finished("2026-12-05");
    expect(saturday.some((task) => task.day === "2026-12-05")).toBe(false);
    expect(sampleToday).toBe("2026-10-19");
  });
});
