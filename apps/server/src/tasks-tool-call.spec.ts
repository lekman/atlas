import { describe, expect, test } from "bun:test";

import { callTool, type HttpConnection } from "./tasks-tool-call";

const token = async () => "test-token";

const answering = (body: string, status = 200): HttpConnection => ({
  url: "http://tasks.test/mcp",
  token,
  fetch: async () => new Response(body, { status }),
});

const result = (text: string, isError = false) =>
  JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    result: { isError, content: [{ type: "text", text }] },
  });

describe("callTool", () => {
  test("sends one tools/call with the token, and reads a JSON answer", async () => {
    let sent: { body: unknown; authorization: string | null } | undefined;
    const answer = await callTool(
      {
        url: "http://tasks.test/mcp",
        token,
        fetch: async (_url, init) => {
          sent = {
            body: JSON.parse(String(init.body)),
            authorization: new Headers(init.headers).get("authorization"),
          };
          return new Response(result(JSON.stringify({ id: "task-1" })));
        },
      },
      "task_get",
      { id: "task-1" },
    );
    expect(answer).toEqual({ id: "task-1" });
    expect(sent).toEqual({
      authorization: "Bearer test-token",
      body: {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "task_get", arguments: { id: "task-1" } },
      },
    });
  });

  test("reads the last server-sent event", async () => {
    const body = `event: message\ndata: ${result('{"state":"todo"}')}\n\n`;
    expect(await callTool(answering(body), "task_get", {})).toEqual({
      state: "todo",
    });
  });

  test("names the status of an HTTP failure", async () => {
    await expect(
      callTool(answering("no", 401), "task_get", {}),
    ).rejects.toThrow("the tasks API answered HTTP 401");
  });

  test("fails when the answer or the tool's text is not JSON", async () => {
    await expect(
      callTool(answering("not json"), "task_get", {}),
    ).rejects.toThrow("the tasks API's answer to task_get was not JSON");
    await expect(
      callTool(answering(result("not json")), "task_get", {}),
    ).rejects.toThrow("the tasks API's answer to task_get was not JSON");
  });

  test("keeps the parse error as the cause", async () => {
    const failure = await callTool(answering("not json"), "task_get", {}).then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).cause).toBeInstanceOf(SyntaxError);
    const inner = await callTool(
      answering(result("not json")),
      "task_get",
      {},
    ).then(
      () => undefined,
      (error: unknown) => error,
    );
    expect((inner as Error).cause).toBeInstanceOf(SyntaxError);
  });

  test("names a JSON-RPC error and keeps a tool refusal's message", async () => {
    const error = JSON.stringify({ jsonrpc: "2.0", id: 1, error: {} });
    await expect(callTool(answering(error), "task_get", {})).rejects.toThrow(
      "the tasks API refused task_get",
    );
    await expect(
      callTool(answering(result("Unknown client.", true)), "task_get", {}),
    ).rejects.toThrow("task_get: Unknown client.");
  });
});
