import { describe, expect, test } from "bun:test";
import { PythonText } from "../../core/python-text";
import { DetailSteps } from "./detail-steps";
import {
  DETAIL_INPUT_MAX,
  DETAIL_OUTPUT_MAX,
  DETAIL_TEXT_MAX,
  WHOLE_INPUT_MAX,
  WHOLE_INPUT_PAGE,
} from "./types";

const line = (fields: Record<string, unknown>) => JSON.stringify(fields);
const length = (value: unknown) => PythonText.length(String(value));
const CAP = WHOLE_INPUT_MAX;

// Ported from test_herdr.py DetailEntries (the image case is in detail-blocks.spec.ts).
describe("DetailEntries", () => {
  test("each step with an id and tool calls with their input and result", () => {
    const lines = [
      line({
        type: "user",
        uuid: "u1",
        timestamp: "t1",
        message: { role: "user", content: "Fix the test" },
      }),
      line({
        type: "assistant",
        uuid: "a1",
        timestamp: "t2",
        message: {
          content: [
            { type: "thinking", thinking: "Run it first." },
            {
              type: "tool_use",
              id: "toolu_1",
              name: "Bash",
              input: { command: "bun test", description: "Run the tests" },
            },
          ],
        },
      }),
      line({
        type: "user",
        uuid: "r1",
        timestamp: "t3",
        message: {
          content: [
            {
              type: "tool_result",
              tool_use_id: "toolu_1",
              content: [{ type: "text", text: "1 fail" }],
              is_error: true,
            },
          ],
        },
      }),
      line({
        type: "assistant",
        uuid: "a2",
        timestamp: "t4",
        message: { content: [{ type: "text", text: "Fixed." }] },
      }),
      line({
        type: "system",
        uuid: "s1",
        subtype: "away_summary",
        timestamp: "t5",
        content: "Tests pass.",
      }),
      line({
        type: "user",
        uuid: "m1",
        isMeta: true,
        timestamp: "t6",
        message: { content: "caveat" },
      }),
      line({
        type: "assistant",
        uuid: "x1",
        isSidechain: true,
        timestamp: "t7",
        message: { content: [{ type: "text", text: "x" }] },
      }),
    ];
    const steps = DetailSteps.entries(lines);
    expect(steps).toEqual([
      { id: "u1", role: "user", at: "t1", text: "Fix the test" },
      { id: "a1:0", at: "t2", role: "thinking", text: "Run it first." },
      {
        id: "a1:1",
        at: "t2",
        role: "tool",
        tool: "Bash",
        text: "Run the tests",
        toolUseId: "toolu_1",
        input:
          '{\n  "command": "bun test",\n  "description": "Run the tests"\n}',
      },
      {
        id: "r1:0",
        at: "t3",
        role: "result",
        toolUseId: "toolu_1",
        text: "1 fail",
        isError: true,
      },
      { id: "a2:0", at: "t4", role: "assistant", text: "Fixed." },
      { id: "s1", role: "summary", at: "t5", text: "Tests pass." },
    ]);
    // Not in the Python test: the fields come in Python's order, which the JSON text keeps.
    expect(Object.keys(steps[2] ?? {})).toEqual([
      "id",
      "at",
      "role",
      "tool",
      "text",
      "toolUseId",
      "input",
    ]);
  });

  test("a reply carries its id and output tokens", () => {
    const steps = DetailSteps.entries([
      line({
        type: "assistant",
        uuid: "a",
        timestamp: "t",
        message: {
          id: "msg_1",
          usage: { input_tokens: 9, output_tokens: 420 },
          content: [{ type: "text", text: "Done." }],
        },
      }),
    ]);
    expect(steps[0]?.messageId).toBe("msg_1");
    expect(steps[0]?.outputTokens).toBe(420);
  });

  test("long output keeps its start and end", () => {
    const output = `first line\n${"x".repeat(20000)}\nlast line`;
    const step = DetailSteps.entries([
      line({
        type: "user",
        uuid: "r",
        timestamp: "t",
        message: {
          content: [
            { type: "tool_result", tool_use_id: "toolu_2", content: output },
          ],
        },
      }),
    ])[0];
    expect(length(step?.text)).toBeLessThanOrEqual(DETAIL_OUTPUT_MAX);
    expect(String(step?.text).startsWith("first line")).toBe(true);
    expect(String(step?.text).endsWith("last line")).toBe(true);
    expect(step?.isError).toBe(false);
  });

  test("a local command and its output are user steps", () => {
    const command =
      "<command-name>/context</command-name>\n<command-message>context</command-message>\n<command-args></command-args>";
    const lines = [
      line({
        type: "user",
        uuid: "c1",
        timestamp: "t1",
        message: { role: "user", content: command },
      }),
      line({
        type: "system",
        uuid: "o1",
        subtype: "local_command",
        level: "info",
        timestamp: "t2",
        isMeta: false,
        content:
          "<local-command-stdout>## Context usage\n| a | b |</local-command-stdout>",
        commandRun: { command: "context", args: "" },
      }),
      line({
        type: "system",
        uuid: "o2",
        subtype: "local_command",
        timestamp: "t3",
        content: "  ",
      }),
      line({
        type: "system",
        uuid: "o3",
        subtype: "turn_duration",
        timestamp: "t4",
        content: "12s",
      }),
    ];
    expect(DetailSteps.entries(lines)).toEqual([
      { id: "c1", role: "user", at: "t1", text: command },
      {
        id: "o1",
        role: "user",
        at: "t2",
        text: "<local-command-stdout>## Context usage\n| a | b |</local-command-stdout>",
      },
    ]);
  });

  test("a long local command output keeps its start and end", () => {
    const output = `<local-command-stdout>## Context usage\n${"| row |\n".repeat(5000)}</local-command-stdout>`;
    const step = DetailSteps.entries([
      line({
        type: "system",
        uuid: "o",
        subtype: "local_command",
        timestamp: "t",
        content: output,
      }),
    ])[0];
    expect(length(step?.text)).toBeLessThanOrEqual(DETAIL_TEXT_MAX);
    expect(
      String(step?.text).startsWith("<local-command-stdout>## Context usage"),
    ).toBe(true);
    expect(String(step?.text).endsWith("</local-command-stdout>")).toBe(true);
  });

  test("a question keeps its whole input past a tool input limit", () => {
    const question = {
      question: "Which queue?",
      header: "Queue",
      multiSelect: false,
      options: Array.from({ length: 12 }, (_, n) => ({
        label: `Option ${n}`,
        description: "d".repeat(300),
      })),
    };
    const block = {
      type: "tool_use",
      id: "toolu_q",
      name: "AskUserQuestion",
      input: { questions: [question] },
    };
    const step = DetailSteps.entries([
      line({
        type: "assistant",
        uuid: "a",
        timestamp: "t",
        message: { content: [block] },
      }),
    ])[0];
    expect(length(step?.input)).toBeGreaterThan(DETAIL_INPUT_MAX);
    expect(JSON.parse(String(step?.input))).toEqual({ questions: [question] });
    const bash = { ...block, name: "Bash" };
    const cut = DetailSteps.entries([
      line({
        type: "assistant",
        uuid: "b",
        timestamp: "t",
        message: { content: [bash] },
      }),
    ])[0];
    expect(length(cut?.input)).toBeLessThanOrEqual(DETAIL_INPUT_MAX);
  });
});

const numbered = (count: number, word = "line") =>
  Array.from(
    { length: count },
    (_, n) => `${word} ${n} of the queue file\n`,
  ).join("");
const call = (uuid: string, name: string, data: Record<string, unknown>) =>
  JSON.stringify({
    type: "assistant",
    uuid,
    timestamp: "t",
    message: {
      content: [{ type: "tool_use", id: `toolu_${uuid}`, name, input: data }],
    },
  });

// Ported from test_herdr_inputs.py DetailEntriesDraw.
describe("DetailEntriesDraw", () => {
  test("a large edit is sent whole and a bash command is still cut", () => {
    const data = {
      file_path: "/work/depot/queues.ts",
      old_string: numbered(100),
      new_string: numbered(120),
    };
    const bash = { command: `echo ${"a".repeat(5000)}` };
    const [edit, other] = DetailSteps.entries([
      call("a", "Edit", data),
      call("b", "Bash", bash),
    ]);
    expect(JSON.parse(String(edit?.input))).toEqual(data);
    expect(edit).not.toHaveProperty("inputCut");
    expect(length(other?.input)).toBeLessThanOrEqual(DETAIL_INPUT_MAX);
  });

  test("an edit past the cap names its cut texts", () => {
    const data = {
      file_path: "/work/depot/queues.ts",
      old_string: numbered(3000),
      new_string: numbered(3000),
    };
    const step = DetailSteps.entries([call("a", "Edit", data)])[0];
    expect(step?.inputCut).toEqual(["/old_string", "/new_string"]);
    expect(length(step?.input)).toBeLessThanOrEqual(CAP);
    JSON.parse(String(step?.input));
  });

  test("a page spends its share on the newest calls", () => {
    const data = { file_path: "/work/depot/a.ts", content: numbered(3000) };
    const steps = DetailSteps.entries(
      Array.from({ length: 8 }, (_, n) => call(`w${n}`, "Write", data)),
    );
    const sizes = steps.map((s) => length(s.input));
    expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(
      WHOLE_INPUT_PAGE + DETAIL_INPUT_MAX * steps.length,
    );
    expect(sizes[0]).toBeLessThanOrEqual(DETAIL_INPUT_MAX);
    expect(sizes.at(-1)).toBeGreaterThan(CAP - 200);
    for (const step of steps) {
      expect(step.inputCut).toEqual(["/content"]);
      JSON.parse(String(step.input));
    }
  });

  // Not in the Python tests: an input that cannot be cut keeps the start and end it had.
  test("a drawn input that does not fit keeps its start and end", () => {
    const steps = DetailSteps.entries([
      call("a", "Edit", { file_path: "/x".repeat(CAP) }),
    ]);
    expect(length(steps[0]?.input)).toBeLessThanOrEqual(DETAIL_INPUT_MAX);
    expect(steps[0]).not.toHaveProperty("inputCut");
  });
});
