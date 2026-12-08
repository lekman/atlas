import { describe, expect, it } from "bun:test";

import { createFakeRuntime } from "../fake";
import type { McpApi, RuntimeError, ToolEvent } from "../types";
import { Follow } from "./follow";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const NOW = new Date("2026-11-01T10:00:00Z");
const call = { server: "s", tool: "t", args: null };
const refused = () =>
  // biome-ignore lint/nursery/usePromiseRejectErrors: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
  Promise.reject({ code: "not_granted" });

/** An MCP API whose watch hands each event to the test. */
const scripted = () => {
  let send: (event: ToolEvent) => void = () => undefined;
  let stopped = 0;
  const mcp = {
    watchTool: (
      _s: string,
      _t: string,
      _a: unknown,
      onEvent: (event: ToolEvent) => void,
    ) => {
      send = onEvent;
      return () => {
        stopped += 1;
      };
    },
  } as unknown as McpApi;
  return {
    mcp,
    send: (event: ToolEvent) => send(event),
    stopped: () => stopped,
  };
};

describe("Follow.tool", () => {
  it("hands over data with the cache time, or now", async () => {
    const source = scripted();
    const seen: Array<[unknown, number]> = [];
    Follow.tool(
      Promise.resolve(source.mcp),
      call,
      { onData: (data, at) => seen.push([data, at]) },
      () => NOW,
    );
    await tick();
    source.send({
      type: "data",
      result: { payload: 1, cache: { storedAt: 7 } },
    });
    source.send({ type: "data", result: { payload: 2 } });
    expect(seen).toEqual([
      [1, 7],
      [2, NOW.getTime()],
    ]);
  });

  it("hands over the raw result when asked", async () => {
    const source = scripted();
    const seen: unknown[] = [];
    Follow.tool(
      Promise.resolve(source.mcp),
      call,
      { onData: (data) => seen.push(data), raw: true },
      () => NOW,
    );
    await tick();
    source.send({ type: "data", result: { payload: 1 } });
    expect(seen).toEqual([{ payload: 1 }]);
  });

  it("turns error events and a refused API into RuntimeErrors", async () => {
    const source = scripted();
    const errors: RuntimeError[] = [];
    const handlers = {
      onData: () => undefined,
      onError: (e: RuntimeError) => errors.push(e),
    };
    Follow.tool(Promise.resolve(source.mcp), call, handlers, () => NOW);
    Follow.tool(refused(), call, handlers, () => NOW);
    await tick();
    source.send({ type: "error", error: { code: "rate_limited" } });
    expect(errors).toEqual([{ code: "not_granted" }, { code: "rate_limited" }]);
  });

  it("never starts a watch stopped before the API arrived", async () => {
    const source = scripted();
    const stop = Follow.tool(
      Promise.resolve(source.mcp),
      call,
      { onData: () => undefined },
      () => NOW,
    );
    stop();
    await tick();
    expect(source.stopped()).toBe(0);
  });

  it("stops a started watch and drops later events", async () => {
    const source = scripted();
    const seen: unknown[] = [];
    const stop = Follow.tool(
      Promise.resolve(source.mcp),
      call,
      { onData: (data) => seen.push(data) },
      () => NOW,
    );
    await tick();
    stop();
    source.send({ type: "data", result: { payload: 1 } });
    expect(source.stopped()).toBe(1);
    expect(seen).toEqual([]);
  });
});

describe("Follow.doc", () => {
  it("follows a document until stopped", async () => {
    const fake = createFakeRuntime();
    const db = await fake.use("db");
    const seen: unknown[] = [];
    const stop = Follow.doc(Promise.resolve(db), "board/x", (d) =>
      seen.push(d),
    );
    await tick();
    await db.doc("board/x").set({ n: 1 });
    stop();
    await db.doc("board/x").set({ n: 2 });
    expect(seen).toEqual([undefined, { n: 1 }]);
  });

  it("reports a refused store, unless stopped first", async () => {
    const errors: RuntimeError[] = [];
    Follow.doc(
      refused(),
      "board/x",
      () => undefined,
      (e) => errors.push(e),
    );
    const stop = Follow.doc(
      refused(),
      "board/y",
      () => undefined,
      (e) => errors.push(e),
    );
    stop();
    await tick();
    expect(errors).toEqual([{ code: "not_granted" }]);
  });
});
