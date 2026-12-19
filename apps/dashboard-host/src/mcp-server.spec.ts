// biome-ignore-all lint/correctness/noUnsafeOptionalChaining: baseline in architecture.json
import { afterEach, describe, expect, test } from "bun:test";
import { ToolAnswers, ToolDispatch, ToolList } from "@atlas/dashboard-host";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { DashboardMcpServer } from "./mcp-server";

let client: Client | null = null;

async function connect(relayOnly = false) {
  const dispatch = new ToolDispatch(
    {
      worklist: async (args) =>
        ToolAnswers.ok({ items: [], args }, '{"items": 0}'),
    },
    relayOnly,
  );
  const server = DashboardMcpServer.create({
    list: ToolList.offered(relayOnly),
    call: (name, args) => dispatch.call(name, args),
  });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  client = new Client({ name: "spec", version: "1" });
  await client.connect(clientSide);
  return client;
}

afterEach(async () => {
  await client?.close();
  client = null;
});

describe("DashboardMcpServer", () => {
  test("introduces itself as the Python host did", async () => {
    const connected = await connect();
    expect(connected.getServerVersion()).toEqual({
      name: "dashboard",
      version: "1.0.0",
    });
    expect(connected.getServerCapabilities()?.tools).toEqual({});
  });

  test("lists every tool with its schema as written", async () => {
    const listed = await (await connect()).listTools();
    expect(listed.tools).toEqual(ToolList.all() as never);
  });

  test("answers a call with the tool's content and structured content", async () => {
    const got = await (await connect()).callTool({
      name: "worklist",
      arguments: { a: 1 },
    });
    expect(got).toEqual({
      content: [{ type: "text", text: '{"items": 0}' }],
      structuredContent: { items: [], args: { a: 1 } },
      isError: false,
    });
    const bare = await client?.callTool({ name: "worklist" });
    expect((bare?.structuredContent as { args: unknown }).args).toEqual({});
  });

  test("an unknown tool is a JSON-RPC error, not a tool error", async () => {
    const call = (await connect()).callTool({ name: "no_such_tool" });
    await expect(call).rejects.toMatchObject({ code: -32601 });
    await expect(call).rejects.toThrow("unknown tool no_such_tool");
  });

  test("an unknown method is named in its error, as the Python host named it", async () => {
    const connected = await connect();
    await expect(connected.listResources()).rejects.toMatchObject({
      code: -32601,
      message: expect.stringContaining("method not found: resources/list"),
    });
  });

  test("a relay lists Commander's tools and refuses the rest", async () => {
    const relay = await connect(true);
    expect((await relay.listTools()).tools).toHaveLength(4);
    const got = await relay.callTool({ name: "worklist" });
    expect(got).toEqual({
      content: [{ type: "text", text: "this server only relays to Commander" }],
      isError: true,
    });
  });
});
