import { describe, expect, test } from "bun:test";
import { InputTexts } from "./input-texts";

// The shares case is ported from test_herdr_inputs.py Fit; the rest is not in the Python tests.
describe("InputTexts", () => {
  test("shares split the room and pass on what a short text leaves", () => {
    expect(InputTexts.shares([10, 500, 500], 300)).toEqual([10, 145, 145]);
    expect(InputTexts.shares([10, 20], 300)).toEqual([10, 20]);
  });

  test("the long texts of each tool, with a pointer to each", () => {
    const edit = { file_path: "/a", old_string: "a", new_string: "b" };
    expect(InputTexts.texts("Edit", edit).map((t) => t.pointer)).toEqual([
      "/old_string",
      "/new_string",
    ]);
    const multi = {
      edits: [{ old_string: "a" }, "x", { new_string: "b", old_string: 3 }],
    };
    expect(InputTexts.texts("MultiEdit", multi).map((t) => t.pointer)).toEqual([
      "/edits/0/old_string",
      "/edits/2/new_string",
    ]);
    expect(InputTexts.texts("Write", { content: "c" })[0]?.key).toBe("content");
    expect(InputTexts.texts("Write", { content: 1 })).toEqual([]);
    expect(InputTexts.texts("Bash", { command: "ls" })).toEqual([]);
  });

  test("a text counts its escapes, without its quotes", () => {
    expect(InputTexts.encoded('a"\n')).toBe(5);
    expect(InputTexts.encoded("😀")).toBe(1);
  });

  test("a cut ends at a line break, or inside a first line that is too long", () => {
    expect(InputTexts.cutAtLine("one\ntwo\nthree\n", 9)).toBe("one\n");
    expect(InputTexts.cutAtLine("one\ntwo\nthree\n", 10)).toBe("one\ntwo\n");
    expect(InputTexts.cutAtLine("abcdef", 3)).toBe("abc");
    expect(InputTexts.cutAtLine('""""', 4)).toBe('""');
    expect(InputTexts.cutAtLine("😀😀😀", 2)).toBe("😀😀");
    expect(InputTexts.cutAtLine("abc", -1)).toBe("");
  });
});
