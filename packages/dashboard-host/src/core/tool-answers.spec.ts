import { describe, expect, test } from "bun:test";
import { ToolAnswers } from "./tool-answers";

const logged: unknown[][] = [];
const log = { write: (...parts: unknown[]) => logged.push(parts) };

describe("ToolAnswers", () => {
  test("a result goes out as structured content and as Python's JSON text", async () => {
    const got = await ToolAnswers.run("worklist", log, async () => ({ a: 1 }));
    expect(got).toEqual({
      content: [{ type: "text", text: '{"a": 1}' }],
      structuredContent: { a: 1 },
      isError: false,
    });
  });

  test("a tool may give its own text", async () => {
    const got = await ToolAnswers.run(
      "worklist",
      log,
      async () => ({ items: [1, 2] }),
      (result: { items: number[] }) => `${result.items.length}`,
    );
    expect(got.content[0]?.text).toBe("2");
  });

  test("a failure is logged and its first 300 characters answered", async () => {
    logged.length = 0;
    const got = await ToolAnswers.run("herdr_agents", log, async () => {
      throw new Error("x".repeat(400));
    });
    expect(got.isError).toBe(true);
    expect(got.content[0]?.text).toBe("x".repeat(300));
    expect(got.structuredContent).toBeUndefined();
    expect(logged[0]?.slice(0, 2)).toEqual(["herdr_agents", "failed:"]);
  });

  test("a thrown value that is not an Error is written as text", () => {
    expect(ToolAnswers.message("plain")).toBe("plain");
    expect(ToolAnswers.failed("no")).toEqual({
      content: [{ type: "text", text: "no" }],
      isError: true,
    });
  });
});
