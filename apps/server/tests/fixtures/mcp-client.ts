/**
 * An MCP client connected to a fresh API on the invented dataset, as an
 * agent connects to `/mcp`. Specs for the MCP tools share it.
 */
import { sampleDataset } from "@atlas/fixtures";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

import {
  createApi,
  openDatabase,
  seedDataset,
  type Api,
  type AtlasDatabase,
} from "../../src";

/** A connected client, with the API and database behind it. */
export interface McpHarness {
  database: AtlasDatabase;
  api: Api;
  client: Client;
  /** Calls a tool and returns its text, parsed when it is JSON. */
  call(
    name: string,
    args?: Record<string, unknown>,
  ): Promise<{ value: unknown; isError: boolean }>;
}

/** Opens an API on the invented dataset and connects a client to its `/mcp`. */
export async function openMcp(): Promise<McpHarness> {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  const api = createApi({ database, version: "0.0.0-test" });
  const client = new Client({ name: "atlas-test", version: "0.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL("http://atlas.test/mcp"), {
      fetch: async (input, init) => {
        const response = await api.handle(new Request(input, init));
        return response ?? new Response("Not found", { status: 404 });
      },
    }),
  );
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = (await client.callTool({ name, arguments: args })) as {
      content: { type: string; text: string }[];
      isError?: boolean;
    };
    const text = result.content[0]?.text ?? "";
    let value: unknown = text;
    try {
      value = JSON.parse(text);
    } catch {
      // A refusal is plain text.
    }
    return { value, isError: result.isError === true };
  };
  return { database, api, client, call };
}
