import { describe, expect, test } from "bun:test";

import { taskAddInput, tasksApi } from "./dispatcher-connections";
import type { TaskDraft } from "./dispatcher-rules";

const token = async () => "test-token";

const draft: TaskDraft = {
  clientId: "ashgrove",
  title: "Fix it",
  summary: "Fix it now",
  tags: ["from-signal", "github"],
  priority: "high",
  needsYou: true,
};

describe("tasksApi", () => {
  test("adds a task through the tasks API, and reads whether one is open", async () => {
    const calls: Array<{
      url: string;
      body: unknown;
      authorization: string | null;
    }> = [];
    const api = tasksApi({
      url: "http://tasks.test/mcp",
      token,
      fetch: async (url, init) => {
        const body = JSON.parse(String(init.body)) as {
          params: { name: string };
        };
        calls.push({
          url,
          body,
          authorization: new Headers(init.headers).get("authorization"),
        });
        const answer =
          body.params.name === "task_add"
            ? { id: "new-task" }
            : { id: "new-task", state: "done" };
        // The server may answer as one server-sent event.
        return new Response(
          `event: message\ndata: ${JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              content: [{ type: "text", text: JSON.stringify(answer) }],
            },
          })}\n\n`,
        );
      },
    });
    expect(await api.add(draft, "atlas-dispatcher", "2026-11-09")).toEqual({
      id: "new-task",
    });
    expect(await api.isOpen("new-task")).toBe(false);
    expect(calls[0]).toEqual({
      url: "http://tasks.test/mcp",
      authorization: "Bearer test-token",
      body: {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "task_add",
          arguments: taskAddInput(draft, "atlas-dispatcher", "2026-11-09"),
        },
      },
    });
  });

  test("fails when task_add gives no id", async () => {
    const api = tasksApi({
      url: "http://tasks.test/mcp",
      token,
      fetch: async () =>
        Response.json({
          jsonrpc: "2.0",
          id: 1,
          result: { content: [{ type: "text", text: "{}" }] },
        }),
    });
    await expect(
      api.add(draft, "atlas-dispatcher", "2026-11-09"),
    ).rejects.toThrow("task_add gave no id");
  });

  test("reports a refusal by its message, and an HTTP failure by its status alone", async () => {
    const refused = tasksApi({
      url: "http://tasks.test/mcp",
      token,
      fetch: async () =>
        Response.json({
          jsonrpc: "2.0",
          id: 1,
          result: {
            isError: true,
            content: [
              {
                type: "text",
                text: "Unknown client. Find the client id with client_list.",
              },
            ],
          },
        }),
    });
    await expect(refused.isOpen("x")).rejects.toThrow(
      "task_get: Unknown client",
    );
    const down = tasksApi({
      url: "http://tasks.test/mcp",
      token,
      fetch: async () => new Response("no", { status: 401 }),
    });
    await expect(down.isOpen("x")).rejects.toThrow(
      "the tasks API answered HTTP 401",
    );
  });
});

describe("taskAddInput", () => {
  test("marks a task that needs you as waiting on you", () => {
    expect(
      taskAddInput(
        { ...draft, tags: ["from-signal"] },
        "atlas-dispatcher",
        "2026-11-09",
      ),
    ).toMatchObject({
      blocked: true,
      blockedOn: { since: "2026-11-09", waitingFor: "You" },
    });
  });

  test("leaves out what a draft does not have", () => {
    const input = taskAddInput(
      { ...draft, needsYou: false },
      "atlas-dispatcher",
      "2026-11-09",
    );
    expect(input).toEqual({
      by: "atlas-dispatcher",
      clientId: "ashgrove",
      title: "Fix it",
      summary: "Fix it now",
      tags: ["from-signal", "github"],
      priority: "high",
      kind: "work",
      scheduledFor: "2026-11-09",
    });
  });
});
