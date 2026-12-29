import { describe, expect, test } from "bun:test";

import { tasksMessages } from "./message-api";

/** A tasks server that answers each tool call with `answer(name)`. */
function connection(answer: (name: string) => unknown) {
  const names: string[] = [];
  return {
    names,
    value: {
      url: "http://tasks.test/mcp",
      token: async () => "secret",
      fetch: async (_url: unknown, init: { body?: unknown }) => {
        const name = (
          JSON.parse(String(init.body)) as { params: { name: string } }
        ).params.name;
        names.push(name);
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              content: [{ type: "text", text: JSON.stringify(answer(name)) }],
            },
          }),
        );
      },
    },
  };
}

describe("tasks messages", () => {
  test("send returns the id and time the tasks server gave", async () => {
    const tasks = connection(() => ({
      id: "m-1",
      createdAt: "2026-03-12T09:00:00Z",
    }));
    const api = tasksMessages(tasks.value);
    expect(await api.send({ to: "a", clientId: "c", text: "Hi" })).toEqual({
      id: "m-1",
      createdAt: "2026-03-12T09:00:00Z",
    });
    expect(tasks.names).toEqual(["message_send"]);
  });

  test("send fails when the answer has no id", async () => {
    const api = tasksMessages(connection(() => ({})).value);
    await expect(
      api.send({ to: "a", clientId: "c", text: "Hi" }),
    ).rejects.toThrow("message_send gave no id");
  });

  test("inbox reads a bare list and keeps delivery times", async () => {
    const api = tasksMessages(
      connection(() => [{ id: "m-1", deliveredAt: "t" }, { id: "m-2" }, {}])
        .value,
    );
    expect(await api.inbox("a", "t0")).toEqual([
      { id: "m-1", deliveredAt: "t" },
      { id: "m-2" },
    ]);
  });
});
