// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { type McpHarness, openMcp } from "../tests/fixtures/mcp-client";
import { openDatabase } from "./database";
import { handleMcp } from "./mcp";
import { seedDataset } from "./store";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

describe("createMcpServer", () => {
  test("lists every tool by name", async () => {
    const { tools } = await mcp.client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "answer_question",
      "ask_question",
      "close_question",
      "launch_vessel",
      "list_agents",
      "list_my_work",
      "list_open_questions",
      "name_ship",
      "report_activity",
      "report_status",
      "return_vessel",
      "send_message",
    ]);
  });

  test("a write reaches open streams like a posted event", async () => {
    const controller = new AbortController();
    const stream = await mcp.api.handle(
      new Request("http://atlas.test/api/stream", {
        signal: controller.signal,
      }),
    );
    await mcp.call("report_status", {
      agentId: "test-runner",
      status: "running",
      note: "Streaming",
    });
    const reader = stream!.body!.getReader();
    const decoder = new TextDecoder();
    let text = "";
    while (!text.includes("Streaming")) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value);
    }
    expect(text).toContain('"agentId":"test-runner"');
    controller.abort();
  });
});

describe("handleMcp", () => {
  function post(origin: string) {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    return handleMcp(
      new Request("http://atlas.test/mcp", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: "{}",
      }),
      {
        database,
        version: "0.0.0-test",
        record: () => {
          throw new Error("not used");
        },
      },
    );
  }

  test("refuses a browser request from another site", async () => {
    expect((await post("https://elsewhere.example")).status).toBe(403);
  });

  test("refuses an Origin that is not a URL", async () => {
    expect((await post("null")).status).toBe(403);
  });

  test("lets a request from its own host through", async () => {
    expect((await post("http://atlas.test")).status).not.toBe(403);
  });
});
