import { describe, expect, it } from "bun:test";

import type { ToolEvent } from "../types";
import { ServerMcp } from "./mcp";
import type { ServerRequest } from "./types";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("ServerMcp.create", () => {
  it("posts a dashboard tool call with its arguments", async () => {
    const sent: unknown[][] = [];
    const request: ServerRequest = async (...call) => {
      sent.push(call);
      return { rows: 1 };
    };
    const mcp = ServerMcp.create(request);
    expect(await mcp.callTool("host:dashboard", "a b", { x: 1 })).toEqual({
      rows: 1,
    });
    await mcp.callTool("host:dashboard", "t");
    expect(sent).toEqual([
      ["POST", "/api/host/dashboard/a%20b", { x: 1 }],
      ["POST", "/api/host/dashboard/t", {}],
    ]);
  });

  it("sends the calls of a connector the server signs in to", async () => {
    const sent: unknown[] = [];
    const mcp = ServerMcp.create(
      async (...call) => sent.push(call),
      ["Some Tracker"],
    );
    await mcp.callTool("Some Tracker", "items", { board: 1 });
    expect(sent).toEqual([
      ["POST", "/api/connectors/Some%20Tracker/items", { board: 1 }],
    ]);
  });

  it("refuses any other server without a request", async () => {
    let sent = 0;
    const mcp = ServerMcp.create(async () => sent++);
    await expect(mcp.callTool("other", "t")).rejects.toEqual({
      code: "server_not_connected",
    });
    expect(sent).toBe(0);
  });

  it("watches again on data and stops on a code that will not change", async () => {
    let calls = 0;
    const mcp = ServerMcp.create(async () => {
      calls++;
      // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
      if (calls > 2) throw { code: "not_granted" };
      return calls;
    });
    const events: ToolEvent[] = [];
    const stop = mcp.watchTool(
      "host:dashboard",
      "t",
      null,
      (e) => events.push(e),
      { refetchInterval: 1 },
    );
    await wait(30);
    stop();
    expect(events).toEqual([
      { type: "data", result: 1 },
      { type: "data", result: 2 },
      { type: "error", error: { code: "not_granted" } },
    ]);
  });

  it("tells nothing after it is stopped", async () => {
    const mcp = ServerMcp.create(async () => 1);
    const events: ToolEvent[] = [];
    const stop = mcp.watchTool("host:dashboard", "t", null, (e) =>
      events.push(e),
    );
    stop();
    await wait(5);
    expect(events).toEqual([]);
  });
});
