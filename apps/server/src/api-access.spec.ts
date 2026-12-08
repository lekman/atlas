import { sampleDataset } from "@atlas/fixtures";
import { beforeEach, describe, expect, test } from "bun:test";

import { admit, seesEverything } from "./api-access";
import { createApiContext } from "./api-context";
import { openDatabase, type AtlasDatabase } from "./database";
import type { NodeLookup } from "./identity";
import { issueMachineToken } from "./machines";
import { seedDataset } from "./store";

const nodes: Record<string, string> = { "100.64.0.1": "node-laptop" };
const lookupNode: NodeLookup = async (address) => nodes[address];

let database: AtlasDatabase;

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
});

const context = (requireTokens = false) =>
  createApiContext({
    database,
    version: "0.0.0-test",
    requireTokens,
    lookupNode,
  });

const request = (headers: Record<string, string> = {}) =>
  new Request("http://atlas.test/api/dataset", { headers });

const statusOf = (admitted: Awaited<ReturnType<typeof admit>>) =>
  "response" in admitted ? admitted.response.status : "admitted";

describe("seesEverything", () => {
  test("a person, or a machine that sees every client", () => {
    expect(
      seesEverything({ kind: "person", login: "someone@example.com" }),
    ).toBe(true);
    expect(seesEverything({ kind: "anonymous" })).toBe(false);
  });
});

describe("admit", () => {
  test("admits an anonymous caller until tokens are required", async () => {
    expect(statusOf(await admit(context(), request(), false))).toBe("admitted");
    expect(statusOf(await admit(context(true), request(), false))).toBe(401);
  });

  test("admits a person when tokens are required", async () => {
    const person = request({ "tailscale-user-login": "someone@example.com" });
    expect(await admit(context(true), person, false)).toEqual({
      caller: { kind: "person", login: "someone@example.com" },
    });
  });

  test("refuses a wrong token, and sends a scoped machine to MCP", async () => {
    const wrong = request({ authorization: "Bearer atlas_wrong" });
    expect(statusOf(await admit(context(), wrong, false, "100.64.0.1"))).toBe(
      401,
    );
    const token = issueMachineToken(database, {
      id: "laptop",
      nodeStableId: "node-laptop",
      clients: ["halcyon"],
    });
    const scoped = request({ authorization: `Bearer ${token}` });
    expect(statusOf(await admit(context(), scoped, false, "100.64.0.1"))).toBe(
      403,
    );
  });

  test("MCP needs a machine token when tokens are required", async () => {
    const person = request({ "tailscale-user-login": "someone@example.com" });
    expect(statusOf(await admit(context(true), person, true))).toBe(401);
  });
});
