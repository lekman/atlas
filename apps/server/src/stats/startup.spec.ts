import { describe, expect, spyOn, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { MapStats } from "@atlas/core";

import { readConfiguration } from "../configuration";
import { openDatabase } from "../database";
import { StatsStartup } from "./startup";

const person = () =>
  new Request("http://atlas.test/api/stats", {
    headers: { "tailscale-user-login": "pilot@example.com" },
  });

describe("StatsStartup", () => {
  test("serves invented stats on the invented dataset without a task database", async () => {
    let asked = 0;
    const route = StatsStartup.route({
      configuration: readConfiguration({ ATLAS_SEED: "fixtures" }),
      database: openDatabase(":memory:"),
      environment: {},
      sample: (today, asOf) => {
        asked += 1;
        return {
          finished: [],
          xp: 150,
          capacity: [],
          today,
          asOf,
          estimatedBefore: null,
        };
      },
    });
    const body = MapStats.parse(await (await route.handle(person()))?.json());
    expect(asked).toBe(1);
    expect(body.pilot.level).toBe(2);
  });

  test("counts from the stored history and the day log when no dataset is invented", async () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-stats-"));
    const log = join(folder, "capacity.jsonl");
    writeFileSync(
      log,
      '{"date":"2026-12-01","done":2,"valuePoints":4,"effortSum":5,"hours":4,"meetingHours":1}\n{bad',
    );
    const route = StatsStartup.route({
      configuration: readConfiguration({}),
      database: openDatabase(":memory:"),
      environment: { ATLAS_CAPACITY_FILE: log },
      sample: () => {
        throw new Error("must not invent stats");
      },
    });
    const body = MapStats.parse(await (await route.handle(person()))?.json());
    expect(body.pilot.lastDay?.date).toBe("2026-12-01");
    expect(body.pilot.yield.lastDay).toBe(1);
  });

  test("reads a missing file as nothing", () => {
    expect(StatsStartup.readText("/no/such/capacity.jsonl")).toBeUndefined();
  });

  test("logs a file that is there but cannot be read, and reads it as nothing", () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-capacity-"));
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      expect(StatsStartup.readText(folder)).toBeUndefined();
      expect(String(warn.mock.calls[0]?.[0])).toContain(folder);
    } finally {
      warn.mockRestore();
    }
  });

  test("opens no connection to the task database until the first read", () => {
    const read = StatsStartup.postgres({
      hostname: "tasks.invalid",
      port: 5432,
      database: "tasks",
      username: "atlas",
      pollSeconds: 30,
    });
    expect(typeof read).toBe("function");
  });
});
