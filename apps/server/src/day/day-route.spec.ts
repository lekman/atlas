import { describe, expect, test } from "bun:test";

import type { CommanderDay } from "@atlas/core";

import { openDatabase } from "../database";
import { issueMachineToken } from "../machines";
import { DayRoutes } from "./day-route";

const sample: CommanderDay = { version: 1, date: "2026-12-07" };

/** A route over an in-memory database, whose reader gives `sample` for its own date. */
function route(options: { requireTokens?: boolean; failing?: boolean } = {}) {
  const database = openDatabase(":memory:");
  const lines: string[] = [];
  const asked: string[] = [];
  const day = DayRoutes.create({
    database,
    timeZone: "Europe/Stockholm",
    now: () => new Date("2026-12-06T23:30:00Z"),
    lookupNode: async () => "node-kestrel",
    log: (line) => lines.push(line),
    read: async (date) => {
      asked.push(date);
      if (options.failing) throw new Error("export failed");
      return date === sample.date ? sample : null;
    },
    ...(options.requireTokens ? { requireTokens: true } : {}),
  });
  return { database, day, lines, asked };
}

const get = (query = "", headers: Record<string, string> = {}) =>
  new Request(`http://atlas.test/api/day${query}`, { headers });

describe("DayRoutes", () => {
  test("answers today in the operator's time zone", async () => {
    const { day, asked } = route();
    const response = await day.handle(get(), "127.0.0.1");
    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual({ date: "2026-12-07", day: sample });
    expect(asked).toEqual(["2026-12-07"]);
  });

  test("answers a day with no file as an empty day", async () => {
    const response = await route().day.handle(
      get("?date=2026-12-01"),
      "127.0.0.1",
    );
    expect(await response?.json()).toEqual({ date: "2026-12-01", day: null });
  });

  test("refuses a date that is not a day", async () => {
    for (const date of ["../x", "2026-02-30", "2026-13-01"]) {
      const response = await route().day.handle(
        get(`?date=${date}`),
        "127.0.0.1",
      );
      expect(response?.status).toBe(400);
    }
    expect(DayRoutes.isDay("2028-02-29")).toBe(true);
  });

  test("answers 503 and logs no day text when the export fails", async () => {
    const { day, lines } = route({ failing: true });
    const response = await day.handle(get(), "127.0.0.1");
    expect(response?.status).toBe(503);
    expect(lines).toEqual([
      "day unreadable: the day export failed or broke the contract",
    ]);
  });

  test("leaves other paths and refuses other methods", async () => {
    const { day } = route();
    expect(
      await day.handle(new Request("http://atlas.test/api/stats")),
    ).toBeUndefined();
    const post = new Request("http://atlas.test/api/day", { method: "POST" });
    expect((await day.handle(post, "127.0.0.1"))?.status).toBe(405);
  });

  test("refuses a machine that may not see every client", async () => {
    const { database, day } = route();
    const token = issueMachineToken(database, {
      id: "kestrel-runner",
      nodeStableId: "node-kestrel",
      clients: ["kestrel"],
    });
    const response = await day.handle(
      get("", { authorization: `Bearer ${token}` }),
      "100.64.0.9",
    );
    expect(response?.status).toBe(403);
  });

  test("refuses an unnamed caller when tokens are required", async () => {
    const response = await route({ requireTokens: true }).day.handle(
      get(),
      "100.64.0.9",
    );
    expect(response?.status).toBe(401);
  });
});
