import { sampleDataset } from "@atlas/fixtures";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { expect, test } from "bun:test";

import { createApi, openDatabase, seedDataset } from "../src";
import { refuseMcpMethod } from "../src/mcp-method";

/** Counts the GETs an MCP SDK client sends to `/mcp` over 2.5 seconds. */
async function getsIn(answer: (request: Request) => Promise<Response>) {
  const methods: string[] = [];
  const client = new Client({ name: "atlas-test", version: "0.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL("http://atlas.test/mcp"), {
      fetch: async (input, init) => {
        methods.push(init?.method ?? "GET");
        return answer(new Request(input, init));
      },
    }),
  );
  await new Promise((done) => setTimeout(done, 2500));
  const { tools } = await client.listTools();
  await client.close();
  expect(tools.length).toBeGreaterThan(0);
  return methods.filter((method) => method === "GET").length;
}

/**
 * The server answers `/mcp` as `main.ts` does: the method check first,
 * then the API. An SDK client, as Claude Code connects, asks for the stream
 * once and stops. Without the check it asks again every second.
 */
test("an MCP client asks for the stream once, not every second", async () => {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  const api = createApi({ database, version: "0.0.0-test" });
  const apiOnly = async (request: Request) =>
    (await api.handle(request)) ?? new Response("Not found", { status: 404 });
  expect(await getsIn(apiOnly)).toBeGreaterThan(1);
  expect(
    await getsIn(
      async (request) => refuseMcpMethod(request) ?? apiOnly(request),
    ),
  ).toBe(1);
}, 10000);
