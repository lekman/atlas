import { describe, expect, test } from "bun:test";
import { PythonText } from "../../core/python-text";
import { TEXT_MAX } from "../short-text";
import { TranscriptSteps } from "./transcript-steps";

/** One transcript line, as the Python tests' `line(**fields)` writes it. */
const line = (fields: Record<string, unknown>) => JSON.stringify(fields);

// Ported from test_herdr.py Entries.
describe("Entries", () => {
  test("keeps the conversation and drops the rest", () => {
    const lines = [
      line({
        type: "user",
        timestamp: "t1",
        message: { role: "user", content: "Fix the test" },
      }),
      line({
        type: "assistant",
        timestamp: "t2",
        message: {
          content: [
            { type: "thinking", thinking: "hidden" },
            {
              type: "tool_use",
              name: "Bash",
              input: { command: "bun test", description: "Run the tests" },
            },
          ],
        },
      }),
      line({
        type: "user",
        timestamp: "t3",
        message: { content: [{ type: "tool_result", content: "ok" }] },
      }),
      line({
        type: "assistant",
        timestamp: "t4",
        message: { content: [{ type: "text", text: "Fixed." }] },
      }),
      line({
        type: "system",
        subtype: "away_summary",
        timestamp: "t5",
        content: "Tests pass.",
      }),
      line({ type: "attachment", timestamp: "t6" }),
      line({
        type: "assistant",
        isSidechain: true,
        timestamp: "t7",
        message: { content: [{ type: "text", text: "x" }] },
      }),
      line({
        type: "user",
        isMeta: true,
        timestamp: "t8",
        message: { content: "caveat" },
      }),
      "not json",
    ];
    expect(TranscriptSteps.entries(lines)).toEqual([
      { role: "user", at: "t1", text: "Fix the test" },
      { role: "tool", at: "t2", tool: "Bash", text: "Run the tests" },
      { role: "assistant", at: "t4", text: "Fixed." },
      { role: "summary", at: "t5", text: "Tests pass." },
    ]);
  });

  test("question tool shows its question", () => {
    const lines = [
      line({
        type: "assistant",
        timestamp: "t",
        message: {
          content: [
            {
              type: "tool_use",
              name: "AskUserQuestion",
              input: {
                questions: [{ question: "Which colour?", options: [] }],
              },
            },
          ],
        },
      }),
    ];
    expect(TranscriptSteps.entries(lines)[0]?.text).toBe("Which colour?");
  });

  test("long text is cut", () => {
    const text = String(
      TranscriptSteps.entries([
        line({
          type: "user",
          timestamp: "t",
          message: { content: "x".repeat(5000) },
        }),
      ])[0]?.text,
    );
    expect(PythonText.length(text)).toBe(TEXT_MAX);
    expect(text.endsWith("…")).toBe(true);
  });
});

// Not in the Python tests: the parts of `entries` and `tool_summary` the cases above do not reach.
describe("Entries edges", () => {
  test("a record with no time has at null, and a long reply keeps its end", () => {
    const reply = `start ${"x".repeat(5000)} end`;
    const steps = TranscriptSteps.entries([
      line({
        type: "assistant",
        message: { content: [{ type: "text", text: reply }, "not a block"] },
      }),
      line({
        type: "assistant",
        message: { content: "a reply as a string is left out" },
      }),
      line({
        type: "user",
        isSidechain: [],
        message: { content: "an empty list is false" },
      }),
      "[1, 2]",
    ]);
    expect(steps[0]?.at).toBeNull();
    expect(String(steps[0]?.text).endsWith("end")).toBe(true);
    expect(steps[1]).toEqual({
      role: "user",
      at: null,
      text: "an empty list is false",
    });
    expect(steps.length).toBe(2);
  });

  test("a summary is the first field with words, on its first line", () => {
    expect(
      TranscriptSteps.toolSummary({
        input: { command: "  \n", file_path: " /a/b.ts\nmore " },
      }),
    ).toBe("/a/b.ts");
    expect(
      TranscriptSteps.toolSummary({ input: { description: "x".repeat(300) } }),
    ).toBe(`${"x".repeat(199)}…`);
    expect(
      TranscriptSteps.toolSummary({ input: { questions: ["not a question"] } }),
    ).toBe("");
    expect(TranscriptSteps.toolSummary({ input: "not an object" })).toBe("");
  });

  test("a result's text from a string or its blocks", () => {
    expect(TranscriptSteps.resultText("plain")).toBe("plain");
    expect(
      TranscriptSteps.resultText([
        { type: "text", text: "a" },
        { type: "text" },
        "x",
        { type: "image" },
      ]),
    ).toBe("a\n\n[image]");
    expect(TranscriptSteps.resultText(null)).toBe("");
  });
});
