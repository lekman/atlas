import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { openMcp, type McpHarness } from "../tests/fixtures/mcp-client";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

describe("ask_question", () => {
  test("returns at once, and the question closes on its first answer", async () => {
    const asked = await mcp.call("ask_question", {
      session: { address: "halcyon-builder", account: "ultra-a" },
      clientId: "halcyon",
      taskId: "cut-over",
      questions: [
        {
          question: "Which region should the cut-over use?",
          options: [{ label: "West" }, { label: "North" }],
        },
      ],
    });
    expect(asked.isError).toBe(false);
    const { questionId, state } = asked.value as {
      questionId: string;
      state: string;
    };
    expect(state).toBe("open");
    const first = await mcp.call("answer_question", {
      questionId,
      answer: "West",
    });
    expect(first.value).toEqual({ questionId, state: "answered" });
    const second = await mcp.call("answer_question", {
      questionId,
      answer: "North",
    });
    expect(second.isError).toBe(true);
    expect(String(second.value)).toContain("is already answered");
    expect(mcp.api.questions.get(questionId)?.answers).toEqual({
      "Which region should the cut-over use?": "West",
    });
  });

  test("refuses card text", async () => {
    const asked = await mcp.call("ask_question", {
      session: { address: "kestrel-agent" },
      clientId: "kestrel",
      cardOnly: true,
      title: "A question waits",
      questions: [{ question: "Secret?", options: [] }],
    });
    expect(asked.isError).toBe(true);
  });
});

describe("close_question", () => {
  test("a card refuses an answer and closes as answered elsewhere", async () => {
    const asked = await mcp.call("ask_question", {
      session: { address: "kestrel-agent" },
      clientId: "kestrel",
      cardOnly: true,
      title: "A question waits in the client's own tools",
      questions: [],
    });
    const { questionId } = asked.value as { questionId: string };
    const answered = await mcp.call("answer_question", {
      questionId,
      answer: "Yes",
    });
    expect(answered.isError).toBe(true);
    expect(String(answered.value)).toContain("card-only");
    const closed = await mcp.call("close_question", {
      questionId,
      resolution: "answered-elsewhere",
    });
    expect(closed.value).toEqual({ questionId, state: "answered" });
  });
});
