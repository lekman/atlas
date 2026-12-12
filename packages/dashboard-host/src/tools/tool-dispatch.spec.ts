import { describe, expect, test } from "bun:test";
import { ToolAnswers } from "../core/tool-answers";
import { ToolDispatch, UnknownTool } from "./tool-dispatch";

const handlers = {
  worklist: async () => ToolAnswers.ok({ items: [] }),
  commander_requests: async () => ToolAnswers.ok({ items: [] }),
};

describe("ToolDispatch", () => {
  test("sends a call to its tool", async () => {
    const got = await new ToolDispatch(handlers, false).call("worklist", {});
    expect(got.structuredContent).toEqual({ items: [] });
  });

  test("an unknown tool is JSON-RPC's method not found", async () => {
    const call = new ToolDispatch(handlers, false).call("toString", {});
    await expect(call).rejects.toBeInstanceOf(UnknownTool);
    await expect(call).rejects.toMatchObject({
      code: -32601,
      message: "unknown tool toString",
    });
  });

  test("a relay answers only Commander's tools", async () => {
    const relay = new ToolDispatch(handlers, true);
    expect(await relay.call("worklist", {})).toEqual(
      ToolAnswers.failed("this server only relays to Commander"),
    );
    expect((await relay.call("commander_requests", {})).isError).toBe(false);
  });
});
