// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";

import { consoleTools } from "./harness-tools-console";

type Tool = (args?: Record<string, unknown>) => {
  structuredContent: Record<string, unknown>;
};
const tools = new Function(
  "window",
  `const tools = {${consoleTools}\n};\nreturn tools;`,
)({}) as Record<string, Tool>;
const answer = (name: string, args: Record<string, unknown> = {}) =>
  tools[`host:dashboard/${name}`]!(args).structuredContent;

describe("the console's stand-in tools", () => {
  test("answer herdr_thread with detail and a cursor, as the host does", () => {
    const first = answer("herdr_thread", { address: "server/t8" });
    expect(first).toMatchObject({
      address: "server/t8",
      sessionId: expect.any(String),
      size: expect.any(Number),
      from: 0,
    });
    const entries = first.entries as Array<Record<string, unknown>>;
    expect(entries.every((e) => typeof e.id === "string")).toBe(true);
    expect(entries.map((e) => e.role)).toEqual([
      "user",
      "thinking",
      "tool",
      "result",
      "assistant",
    ]);
    const call = entries.find((e) => e.role === "tool")!;
    const result = entries.find((e) => e.role === "result")!;
    expect(result.toolUseId).toBe(call.toolUseId);
    expect(JSON.parse(call.input as string)).toEqual({
      command: "queues list",
    });
  });

  test("answer a read from the cursor with nothing new", () => {
    const { size } = answer("herdr_thread", { address: "server/t8" });
    const next = answer("herdr_thread", { address: "server/t8", after: size });
    expect(next).toMatchObject({ size, from: size, entries: [] });
  });

  test("list a Herdr terminal of each status", () => {
    const terminals = answer("herdr_agents").terminals as Array<{
      status: string;
    }>;
    expect(terminals.map((t) => t.status).sort()).toEqual([
      "blocked",
      "done",
      "idle",
      "idle",
    ]);
  });
});
