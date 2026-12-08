import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { openMcp, type McpHarness } from "../tests/fixtures/mcp-client";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

type Listed = { id: string; clientId: string; kind?: string };

describe("list_open_questions", () => {
  test("lists a client's open questions and no other client's", async () => {
    const listed = (
      await mcp.call("list_open_questions", { clientId: "halcyon" })
    ).value as Listed[];
    expect(listed.map((question) => question.id)).toContain("drill-window");
    expect(listed.every((question) => question.clientId === "halcyon")).toBe(
      true,
    );
  });

  test("lists an agent's question with its session", async () => {
    const asked = await mcp.call("ask_question", {
      session: { address: "halcyon-builder" },
      clientId: "halcyon",
      questions: [{ question: "Ship it today?", options: [] }],
    });
    const { questionId } = asked.value as { questionId: string };
    const listed = (await mcp.call("list_open_questions")).value as Listed[];
    expect(listed.find((question) => question.id === questionId)).toMatchObject(
      { kind: "agent", session: "halcyon-builder", needsYou: true },
    );
  });
});
