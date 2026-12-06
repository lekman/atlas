import { describe, expect, test } from "bun:test";

import { sampleFileCalls } from "./terminal-edits";

/** A call's input, read back from the JSON the host writes. */
const inputOf = (input: string | undefined) =>
  JSON.parse(input ?? "{}") as Record<string, unknown>;

describe("the sample edits", () => {
  test("answer every call with a result, right after it", () => {
    sampleFileCalls.forEach((step, i) => {
      if (step.role !== "tool") return;
      expect(sampleFileCalls[i + 1]?.role).toBe("result");
      expect(sampleFileCalls[i + 1]?.toolUseId).toBe(step.toolUseId);
    });
  });

  test("name a file in each edit and write, under the session's folder", () => {
    for (const step of sampleFileCalls.filter((s) => s.role === "tool"))
      expect(String(inputOf(step.input).file_path)).toStartWith("/work/depot/");
  });

  test("write a file longer than the chat shows before Show all", () => {
    const write = sampleFileCalls.find((s) => s.tool === "Write");
    const content = String(inputOf(write?.input).content);
    expect(content.split("\n").length).toBeGreaterThan(30);
  });

  test("hold one failed edit", () => {
    expect(sampleFileCalls.filter((s) => s.isError)).toHaveLength(1);
  });

  test("keep every input short enough for the host to send whole", () => {
    for (const step of sampleFileCalls)
      expect((step.input ?? "").length).toBeLessThan(3000);
  });
});
