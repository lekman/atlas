// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { beforeEach, describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { type ApiContext, createApiContext } from "./api-context";
import { sequenceHeader } from "./api-reply";
import { handleRequest } from "./api-routes";
import { openDatabase } from "./database";
import { createSidebarRoutes, type SidebarRoutes } from "./sidebar-routes";
import { seedDataset } from "./store";

let context: ApiContext;
let sidebar: SidebarRoutes;

beforeEach(() => {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  context = createApiContext({
    database,
    version: "0.0.0-test",
    lookupNode: async () => undefined,
  });
  sidebar = createSidebarRoutes({
    database,
    broadcast: context.streams.broadcast,
  });
});

const call = (path: string, init?: RequestInit) =>
  handleRequest(
    context,
    sidebar,
    new Request(`http://atlas.test${path}`, init),
  );

const json = async (path: string) => (await call(path))!.json();

describe("handleRequest", () => {
  test("leaves other paths to the caller", async () => {
    expect(await call("/index.html")).toBeUndefined();
  });

  test("answers health before naming the caller", async () => {
    const health = await json("/api/health");
    expect(health.status).toBe("ok");
    expect(health.version).toBe("0.0.0-test");
  });

  test("serves the dataset with its sequence", async () => {
    const response = (await call("/api/dataset"))!;
    expect(response.headers.get(sequenceHeader)).toBe("0");
    expect(await response.json()).toEqual(sampleDataset);
  });

  test("routes the agents, the digest, questions, a feed and an item log", async () => {
    expect((await json("/api/agents")).agents).toHaveLength(
      sampleDataset.agents.length,
    );
    expect(await json("/api/digest")).toEqual([]);
    expect(await json("/api/questions")).toEqual([]);
    expect(await json("/api/agents/release/feed")).toEqual({
      agentId: "release",
      items: [],
    });
    expect(await json("/api/items/cut-over/log")).toEqual({ entries: [] });
  });

  test("network reports are off without a store, and an unknown route is a 404", async () => {
    expect((await call("/api/hosts/network"))!.status).toBe(404);
    expect((await call("/api/nothing"))!.status).toBe(404);
    expect((await call("/api/dataset", { method: "DELETE" }))!.status).toBe(
      404,
    );
  });

  test("a question action on a missing question is a 404", async () => {
    const response = await call("/api/questions/q-missing/close", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ resolution: "withdrawn" }),
    });
    expect(response!.status).toBe(404);
  });
});
