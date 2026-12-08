import { describe, expect, it } from "bun:test";

import type { ToolEvent } from "../types";
import { FakeMcp } from "./mcp";
import type { FakeCall, ToolHandler } from "./types";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("FakeMcp.create", () => {
  it("answers from the handler and records the call", async () => {
    const calls: FakeCall[] = [];
    const tools = new Map<string, ToolHandler>([["s/t", (args) => args]]);
    const mcp = FakeMcp.create(tools, calls);
    expect(await mcp.callTool("s", "t", { a: 1 })).toEqual({ a: 1 });
    expect(await mcp.callTool("s", "t")).toBeNull();
    expect(calls).toEqual([
      { server: "s", tool: "t", args: { a: 1 } },
      { server: "s", tool: "t", args: null },
    ]);
  });

  it("rejects a tool with no handler with a plain not_in_manifest", async () => {
    const mcp = FakeMcp.create(new Map(), []);
    await expect(mcp.callTool("s", "t")).rejects.toEqual({
      code: "not_in_manifest",
    });
  });

  it("watches through callTool", async () => {
    const calls: FakeCall[] = [];
    const mcp = FakeMcp.create(new Map([["s/t", () => 1]]), calls);
    const events: ToolEvent[] = [];
    const stop = mcp.watchTool("s", "t", null, (e) => events.push(e));
    await wait(0);
    stop();
    expect(events).toEqual([{ type: "data", result: 1 }]);
    expect(calls).toHaveLength(1);
  });
});

describe("FakeMcp.watch", () => {
  it("calls again on each interval until stopped", async () => {
    let n = 0;
    const events: ToolEvent[] = [];
    const stop = FakeMcp.watch(
      async () => ++n,
      (e) => events.push(e),
      { refetchInterval: 5 },
    );
    await wait(30);
    stop();
    const seen = events.length;
    await wait(20);
    expect(seen).toBeGreaterThan(1);
    expect(events).toHaveLength(seen);
  });

  it("calls once without an interval", async () => {
    let n = 0;
    FakeMcp.watch(
      async () => ++n,
      () => undefined,
    );
    await wait(20);
    expect(n).toBe(1);
  });

  it("stops after a code in STOP, and keeps going after any other error", async () => {
    const run = async (code: string) => {
      let n = 0;
      const stop = FakeMcp.watch(
        () => {
          n++;
          // biome-ignore lint/nursery/usePromiseRejectErrors: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
          return Promise.reject({ code });
        },
        () => undefined,
        { refetchInterval: 5 },
      );
      await wait(30);
      stop();
      return n;
    };
    expect(await run("not_granted")).toBe(1);
    expect(await run("not_in_manifest")).toBe(1);
    expect(await run("server_unavailable")).toBeGreaterThan(1);
  });

  it("reports nothing after it is stopped", async () => {
    const events: ToolEvent[] = [];
    FakeMcp.watch(
      async () => 1,
      (e) => events.push(e),
    )();
    await wait(0);
    expect(events).toEqual([]);
  });
});
