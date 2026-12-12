import { describe, expect, test } from "bun:test";
import { TasksError } from "./errors";
import { TasksProtocol } from "./tasks-protocol";

const answered = (text: string, isError = false) =>
  JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    result: { content: [{ type: "text", text }], isError },
  });

describe("TasksProtocol", () => {
  test("checks tasks.json", () => {
    const good = {
      url: "https://tasks.example/mcp",
      clients: { "halcyon-labs": "halcyon" },
    };
    expect(TasksProtocol.configuration(good)).toBe(good);
    for (const bad of [
      { url: "ftp://x", clients: { a: "b" } },
      { url: "https://x", clients: {} },
      {},
    ])
      expect(() => TasksProtocol.configuration(bad)).toThrow(
        "tasks.json needs a url and at least one client",
      );
  });

  test("names the Keychain service", () => {
    expect(TasksProtocol.service({ url: "", clients: {} })).toBe(
      "tasks-mcp-token",
    );
    expect(
      TasksProtocol.service({
        url: "",
        clients: {},
        keychainService: "kestrel-token",
      }),
    ).toBe("kestrel-token");
  });

  test("writes the request as Python's json.dumps", () => {
    expect(TasksProtocol.request("task_get", { id: "é1" })).toBe(
      '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "task_get", "arguments": {"id": "\\u00e91"}}}',
    );
  });

  test("names the HTTP refusal", () => {
    expect(TasksProtocol.refused(401).message).toBe(
      "the tasks server refused the token (401)",
    );
    expect(TasksProtocol.refused(502).message).toBe(
      "the tasks server answered HTTP 502",
    );
  });

  test("reads a JSON answer, plain or as server-sent events", () => {
    expect(
      TasksProtocol.answer(answered('{"revision": 3}'), "task_get"),
    ).toEqual({ revision: 3 });
    const events = `event: message\ndata: ${answered('{"a": 1}')}\n\ndata: ${answered('{"a": 2}')}\n`;
    expect(TasksProtocol.answer(events, "task_get")).toEqual({ a: 2 });
    expect(TasksProtocol.answer(answered("plain words"), "task_get")).toBe(
      "plain words",
    );
    expect(
      TasksProtocol.answer(
        JSON.stringify({ result: { content: [] } }),
        "task_get",
      ),
    ).toBe("");
  });

  test("turns failures into the page's words", () => {
    expect(() => TasksProtocol.answer("<html>", "task_get")).toThrow(
      "the tasks server's answer wasn't JSON",
    );
    expect(() =>
      TasksProtocol.answer(
        JSON.stringify({ error: { message: "x".repeat(300) } }),
        "t",
      ),
    ).toThrow("x".repeat(200));
    expect(() =>
      TasksProtocol.answer(JSON.stringify({ error: null }), "t"),
    ).toThrow("the tasks server returned an error");
    expect(() =>
      TasksProtocol.answer(
        answered("claimed by another session", true),
        "task_update",
      ),
    ).toThrow("claimed by another session");
    expect(() =>
      TasksProtocol.answer(answered("", true), "task_update"),
    ).toThrow("task_update was refused");
    expect(() => TasksProtocol.answer("{}", "t")).not.toThrow();
    try {
      TasksProtocol.answer(answered("", true), "task_update");
    } catch (error) {
      expect(error).toBeInstanceOf(TasksError);
    }
  });
});
