import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { openMcp, type McpHarness } from "../tests/fixtures/mcp-client";
import { readDataset } from "./store";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

const openIds = async () =>
  (
    (await mcp.call("list_open_questions", { clientId: "halcyon" })).value as {
      id: string;
    }[]
  ).map((question) => question.id);

describe("answer_question", () => {
  test("closes a question and makes a decision", async () => {
    expect(await openIds()).toContain("drill-window");
    const answered = await mcp.call("answer_question", {
      questionId: "drill-window",
      answer: "Saturday at ten",
    });
    expect(answered.isError).toBe(false);
    expect(await openIds()).not.toContain("drill-window");
    expect(
      readDataset(mcp.database).decisions.find(
        (decision) => decision.id === "answered-drill-window",
      )?.fromQuestion,
    ).toBe("drill-window");
    const again = await mcp.call("answer_question", {
      questionId: "drill-window",
      answer: "Again",
    });
    expect(again.isError).toBe(true);
  });

  test("refuses a missing answer and an unknown question", async () => {
    const missing = await mcp.call("answer_question", {
      questionId: "drill-window",
    });
    expect(String(missing.value)).toBe("an answer is required");
    const unknown = await mcp.call("answer_question", {
      questionId: "nothing",
      answer: "Yes",
    });
    expect(String(unknown.value)).toBe("no question nothing");
  });
});
