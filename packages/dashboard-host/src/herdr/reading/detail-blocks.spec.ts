import { describe, expect, test } from "bun:test";
import { DetailBlocks } from "./detail-blocks";
import { TranscriptSteps } from "./transcript-steps";

// The image case is ported from test_herdr.py DetailEntries; the rest is not in the Python tests.
describe("DetailBlocks", () => {
  test("an image in a result shows as a word", () => {
    expect(
      TranscriptSteps.resultText([
        { type: "text", text: "Saved" },
        { type: "image" },
      ]),
    ).toBe("Saved\n[image]");
  });

  test("a reply's id and output tokens only on an assistant record with an id", () => {
    expect(
      DetailBlocks.reply("assistant", {
        id: "msg_1",
        usage: { output_tokens: 3 },
      }),
    ).toEqual({ messageId: "msg_1", outputTokens: 3 });
    expect(
      DetailBlocks.reply("assistant", {
        id: "msg_1",
        usage: { output_tokens: 1.5 },
      }),
    ).toEqual({ messageId: "msg_1" });
    // Python's isinstance(True, int) is true, so True is kept as it is.
    expect(
      DetailBlocks.reply("assistant", {
        id: "msg_1",
        usage: { output_tokens: true },
      }),
    ).toEqual({ messageId: "msg_1", outputTokens: true });
    expect(DetailBlocks.reply("assistant", { id: 7 })).toEqual({});
    expect(DetailBlocks.reply("user", { id: "msg_1" })).toEqual({});
  });

  test("thinking and tool calls only from the assistant, results only from the user", () => {
    const step = { id: "u:0", at: "t" };
    expect(
      DetailBlocks.step(step, "user", { type: "thinking", thinking: "x" }),
    ).toBeNull();
    expect(
      DetailBlocks.step(step, "user", { type: "tool_use", name: "Bash" }),
    ).toBeNull();
    expect(
      DetailBlocks.step(step, "assistant", {
        type: "tool_result",
        content: "x",
      }),
    ).toBeNull();
    expect(
      DetailBlocks.step(step, "assistant", { type: "text", text: "  " }),
    ).toBeNull();
    expect(DetailBlocks.step(step, "assistant", { type: "tool_use" })).toEqual({
      ...step,
      role: "tool",
      tool: "",
      text: "",
      toolUseId: "",
      input: "{}",
    });
    expect(
      DetailBlocks.step(step, "user", { type: "tool_result", is_error: 1 }),
    ).toEqual({
      ...step,
      role: "result",
      toolUseId: "",
      text: "",
      isError: false,
    });
  });

  test("an input that is not an object is {}", () => {
    expect(DetailBlocks.input({ input: [1] })).toEqual({});
    expect(DetailBlocks.input({ input: { a: 1 } })).toEqual({ a: 1 });
  });
});
