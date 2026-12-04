import { describe, expect, test } from "bun:test";

import { MapStats } from "@atlas/core";

import { openDatabase } from "../database";
import { issueMachineToken } from "../machines";
import { StatsRoutes } from "./stats-route";
import { StatsServices } from "./stats-service";

const settings = {
  timeZone: "Europe/Stockholm",
  capacityFile: "/unused",
  backfillUntil: "2026-11-01",
};

/** A route over an in-memory database with no task database, as the invented server runs. */
function route(options: { requireTokens?: boolean; failing?: boolean } = {}) {
  const database = openDatabase(":memory:");
  const lines: string[] = [];
  const service = options.failing
    ? { read: () => Promise.reject(new Error("connection refused")) }
    : StatsServices.create({
        database,
        settings,
        readCapacity: () => undefined,
        now: () => new Date("2026-12-03T10:00:00Z"),
      });
  const stats = StatsRoutes.create({
    database,
    service,
    lookupNode: async () => "node-kestrel",
    log: (line) => lines.push(line),
    ...(options.requireTokens ? { requireTokens: true } : {}),
  });
  return { database, stats, lines };
}

const get = (headers: Record<string, string> = {}) =>
  new Request("http://atlas.test/api/stats", { headers });

describe("StatsRoutes", () => {
  test("answers GET /api/stats with stats that match the schema", async () => {
    const response = await route().stats.handle(get(), "127.0.0.1");
    expect(response?.status).toBe(200);
    expect(response?.headers.get("cache-control")).toBe("no-store");
    const body = MapStats.parse(await response?.json());
    expect(body.pilot.level).toBe(1);
    expect(body.systems).toEqual([]);
  });

  test("leaves every other path to the rest of the API, and refuses other methods", async () => {
    const { stats } = route();
    expect(
      await stats.handle(new Request("http://atlas.test/api/dataset")),
    ).toBeUndefined();
    const post = new Request("http://atlas.test/api/stats", { method: "POST" });
    expect((await stats.handle(post))?.status).toBe(405);
  });

  test("lets in callers as the API does", async () => {
    const strict = route({ requireTokens: true });
    expect((await strict.stats.handle(get()))?.status).toBe(401);
    const person = get({ "tailscale-user-login": "pilot@example.com" });
    expect((await strict.stats.handle(person))?.status).toBe(200);
    const narrow = issueMachineToken(strict.database, {
      id: "kestrel-runner",
      nodeStableId: "node-kestrel",
      clients: ["kestrel"],
    });
    const machine = get({ authorization: `Bearer ${narrow}` });
    expect((await strict.stats.handle(machine, "100.64.0.9"))?.status).toBe(
      403,
    );
    const wrong = get({ authorization: "Bearer atlas_wrong" });
    expect((await strict.stats.handle(wrong))?.status).toBe(401);
  });

  test("answers 503 and logs no detail when the stats cannot be read", async () => {
    const { stats, lines } = route({ failing: true });
    expect((await stats.handle(get()))?.status).toBe(503);
    expect(lines).toEqual([
      "stats unreadable: the task database did not answer",
    ]);
  });
});
