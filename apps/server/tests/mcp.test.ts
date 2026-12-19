// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { type McpHarness, openMcp } from "./fixtures/mcp-client";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

describe("an agent's live view and feed", () => {
  async function get(path: string) {
    const response = await mcp.api.handle(
      new Request(`http://atlas.test${path}`),
    );
    return (await response!.json()) as Record<string, unknown>;
  }

  test("GET /api/agents counts the agent's activities", async () => {
    await mcp.call("report_activity", {
      agentId: "test-runner",
      activity: "reading",
      contextTokens: null,
    });
    await mcp.call("report_activity", {
      agentId: "test-runner",
      activity: "shell",
      contextTokens: null,
    });
    await mcp.call("report_activity", {
      agentId: "test-runner",
      activity: "reading",
      contextTokens: null,
    });
    const { agents } = (await get("/api/agents")) as {
      agents: { id: string; activity?: string; activityCounts: object }[];
    };
    const runner = agents.find((agent) => agent.id === "test-runner");
    expect(runner?.activity).toBe("reading");
    expect(runner?.activityCounts).toEqual({ reading: 2, shell: 1 });
  });

  test("the feed holds the agent's reports and questions, newest first", async () => {
    await mcp.call("report_status", {
      agentId: "test-runner",
      status: "idle",
      note: "Done: the drill passed",
    });
    await mcp.call("ask_question", {
      session: { address: "test-runner" },
      clientId: "kestrel",
      questions: [{ question: "Run it again tonight?", options: [] }],
    });
    const { items } = (await get("/api/agents/test-runner/feed")) as {
      items: {
        kind: string;
        at: string;
        text?: string;
        title?: string;
        state?: string;
      }[];
    };
    // Both can land in the same millisecond, so check the order, not the first.
    const times = items.map((item) => item.at);
    expect(times).toEqual([...times].sort().reverse());
    expect(items).toContainEqual(
      expect.objectContaining({ kind: "question", state: "open" }),
    );
    expect(items.some((item) => item.text === "Done: the drill passed")).toBe(
      true,
    );
  });

  test("a report's detail reaches the feed, and an open question counts", async () => {
    await mcp.call("report_status", {
      agentId: "test-runner",
      status: "idle",
      note: "Done: the drill passed",
      detail: "Ran the drill twice. Both passes were green.",
    });
    await mcp.call("ask_question", {
      session: { address: "test-runner" },
      clientId: "kestrel",
      questions: [{ question: "Run it again tonight?", options: [] }],
    });
    const { items } = (await get("/api/agents/test-runner/feed")) as {
      items: { text?: string; detail?: string }[];
    };
    expect(
      items.find((item) => item.text === "Done: the drill passed")?.detail,
    ).toBe("Ran the drill twice. Both passes were green.");
    const { agents } = (await get("/api/agents")) as {
      agents: { id: string; openQuestions: number }[];
    };
    expect(agents.find((a) => a.id === "test-runner")?.openQuestions).toBe(1);
    expect(agents.find((a) => a.id !== "test-runner")?.openQuestions).toBe(0);
  });

  test("the feed leaves out the session reader's own notes", async () => {
    await mcp.call("report_status", {
      agentId: "test-runner",
      status: "idle",
      note: "Session idle",
    });
    const { items } = (await get("/api/agents/test-runner/feed")) as {
      items: { text?: string }[];
    };
    expect(items.some((item) => item.text === "Session idle")).toBe(false);
  });

  test("an unknown agent has an empty feed", async () => {
    expect(await get("/api/agents/nobody/feed")).toEqual({
      agentId: "nobody",
      items: [],
    });
  });
});
