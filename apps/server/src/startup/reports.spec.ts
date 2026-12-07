import { describe, expect, test } from "bun:test";

import { CommanderDay, MapStats } from "@atlas/core";
import { SampleCommanderDay, SampleStats } from "@atlas/fixtures";

import { readConfiguration } from "../configuration";
import { openDatabase } from "../database";
import { ReportStartup } from "./reports";

const person = (path: string) =>
  new Request(`http://atlas.test${path}`, {
    headers: { "tailscale-user-login": "pilot@example.com" },
  });

describe("ReportStartup", () => {
  const routes = ReportStartup.routes(
    readConfiguration({ ATLAS_SEED: "fixtures" }),
    openDatabase(":memory:"),
    { stats: SampleStats.input, day: SampleCommanderDay.evening },
    {},
  );

  test("answers the stats and the day from the invented data", async () => {
    const stats = await (await routes.handle(person("/api/stats")))?.json();
    expect(MapStats.safeParse(stats).success).toBe(true);
    const body = await (
      await routes.handle(person("/api/day?date=2026-10-19"))
    )?.json();
    const day = CommanderDay.parse(body.day);
    expect(day.wrap?.done.length).toBeGreaterThan(0);
  });

  test("leaves every other path to the API", async () => {
    expect(await routes.handle(person("/api/dataset"))).toBeUndefined();
  });
});
