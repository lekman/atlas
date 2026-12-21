import { describe, expect, test } from "bun:test";

import { answerOf } from "./atlas-call";

const reply = (result: unknown) =>
  JSON.stringify({ jsonrpc: "2.0", id: 1, result });

describe("answerOf", () => {
  test("parses a JSON answer", () => {
    const raw = reply({ content: [{ text: '{"agents":[]}' }] });
    expect(answerOf(raw, "list_agents")).toEqual({ agents: [] });
  });

  test("reads the last event of a server-sent reply", () => {
    const raw = `event: message\ndata: ${reply({ content: [{ text: "ok" }] })}\n\n`;
    expect(answerOf(raw, "report_status")).toBe("ok");
  });

  test("throws on a refusal, with the tool's text", () => {
    const raw = reply({ content: [{ text: "no such agent" }], isError: true });
    expect(() => answerOf(raw, "report_status")).toThrow("no such agent");
  });

  test("throws on a protocol error", () => {
    const raw = JSON.stringify({ error: { message: "bad request" } });
    expect(() => answerOf(raw, "list_agents")).toThrow("bad request");
  });
});
