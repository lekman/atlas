import { describe, expect, test } from "bun:test";

import { readConfiguration } from "../configuration";
import { openDatabase } from "../database";
import { DayStartup } from "./day-startup";

const person = () =>
  new Request("http://atlas.test/api/day?date=2026-10-19", {
    headers: { "tailscale-user-login": "pilot@example.com" },
  });

describe("DayStartup", () => {
  test("serves the invented day on the invented dataset without a task database", async () => {
    const route = DayStartup.route({
      configuration: readConfiguration({ ATLAS_SEED: "fixtures" }),
      database: openDatabase(":memory:"),
      environment: {},
      sample: (date) => ({ version: 1, date }),
    });
    const body = await (await route.handle(person()))?.json();
    expect(body).toEqual({
      date: "2026-10-19",
      day: { version: 1, date: "2026-10-19" },
    });
  });

  test("reads day files when no invented day is given", async () => {
    const route = DayStartup.route({
      configuration: readConfiguration({ ATLAS_SEED: "fixtures" }),
      database: openDatabase(":memory:"),
      environment: {
        ATLAS_DAY_FOLDER: "/nonexistent",
        ATLAS_DAY_EXPORT: "/none.ts",
      },
    });
    const body = await (await route.handle(person()))?.json();
    expect(body).toEqual({ date: "2026-10-19", day: null });
  });
});
