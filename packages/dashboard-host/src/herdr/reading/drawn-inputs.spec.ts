import { describe, expect, test } from "bun:test";
import { PythonText } from "../../core/python-text";
import { DrawnInputs, type FittedInput } from "./drawn-inputs";
import { InputTexts } from "./input-texts";
import { DETAIL_INPUT_MAX, WHOLE_INPUT_MAX } from "./types";

const CAP = WHOLE_INPUT_MAX;
const length = (text: string) => PythonText.length(text);

/** Lines of a made-up queue file, as the Python tests' `numbered` writes them. */
const numbered = (count: number, word = "line") =>
  Array.from(
    { length: count },
    (_, n) => `${word} ${n} of the queue file\n`,
  ).join("");

/** A fit that must have happened. */
const fitted = (got: FittedInput | null): FittedInput => {
  if (!got) throw new Error("the input did not fit");
  return got;
};

// Ported from test_herdr_inputs.py Fit (the shares case is in input-texts.spec.ts).
describe("Fit", () => {
  test("an input under the cap is sent whole", () => {
    const data = {
      file_path: "/work/depot/queues.ts",
      old_string: numbered(200),
      new_string: numbered(201),
    };
    const [text, cut] = fitted(DrawnInputs.fit("Edit", data, CAP));
    expect(length(text)).toBeGreaterThan(DETAIL_INPUT_MAX);
    expect(JSON.parse(text)).toEqual(data);
    expect(cut).toEqual([]);
  });

  test("an edit past the cap keeps the start of each text at a line break", () => {
    const [old, now] = [numbered(3000), numbered(3000, "row")];
    const data = {
      file_path: "/work/depot/queues.ts",
      old_string: old,
      new_string: now,
      replace_all: false,
    };
    const [text, cut] = fitted(DrawnInputs.fit("Edit", data, CAP));
    const got = JSON.parse(text);
    expect(length(text)).toBeLessThanOrEqual(CAP);
    expect(cut).toEqual(["/old_string", "/new_string"]);
    expect(
      old.startsWith(got.old_string) && got.old_string.endsWith("\n"),
    ).toBe(true);
    expect(
      now.startsWith(got.new_string) && got.new_string.endsWith("\n"),
    ).toBe(true);
    expect(length(text)).toBeGreaterThan(CAP - 100);
    expect([got.file_path, got.replace_all]).toEqual([
      "/work/depot/queues.ts",
      false,
    ]);
  });

  test("a short text keeps whole and leaves its room to the long one", () => {
    const data = {
      file_path: "/work/depot/queues.ts",
      old_string: "const a = 1;\n",
      new_string: numbered(4000),
    };
    const [text, cut] = fitted(DrawnInputs.fit("Edit", data, CAP));
    const got = JSON.parse(text);
    expect(cut).toEqual(["/new_string"]);
    expect(got.old_string).toBe("const a = 1;\n");
    expect(InputTexts.encoded(got.new_string)).toBeGreaterThan(CAP - 200);
  });

  test("a multi edit names each text it cut", () => {
    const edits = [
      { old_string: "a\n", new_string: "b\n" },
      { old_string: numbered(4000), new_string: "c\n" },
    ];
    const [text, cut] = fitted(
      DrawnInputs.fit(
        "MultiEdit",
        { file_path: "/work/depot/a.ts", edits },
        CAP,
      ),
    );
    const got = JSON.parse(text);
    expect(cut).toEqual(["/edits/1/old_string"]);
    expect(got.edits[0]).toEqual(edits[0]);
    expect(got.edits[1].new_string).toBe("c\n");
    expect(length(text)).toBeLessThanOrEqual(CAP);
  });

  test("a write keeps the start of its content", () => {
    const content = numbered(5000);
    const [text, cut] = fitted(
      DrawnInputs.fit("Write", { file_path: "/work/depot/a.ts", content }, CAP),
    );
    expect(cut).toEqual(["/content"]);
    expect(content.startsWith(JSON.parse(text).content)).toBe(true);
    expect(length(text)).toBeLessThanOrEqual(CAP);
  });

  test("escapes count toward the cap", () => {
    const content = '"quoted"\t\\\n'.repeat(9000);
    const [text, cut] = fitted(
      DrawnInputs.fit(
        "Write",
        { file_path: "/work/depot/a.txt", content },
        CAP,
      ),
    );
    expect(cut).toEqual(["/content"]);
    expect(length(text)).toBeLessThanOrEqual(CAP);
    expect(length(text)).toBeGreaterThan(CAP - 100);
  });

  test("a first line longer than the room is cut inside it", () => {
    const content = "x".repeat(CAP * 2);
    const [text, cut] = fitted(
      DrawnInputs.fit(
        "Write",
        { file_path: "/work/depot/a.min.js", content },
        CAP,
      ),
    );
    expect(cut).toEqual(["/content"]);
    expect(length(text)).toBeLessThanOrEqual(CAP);
    expect(length(JSON.parse(text).content)).toBeGreaterThan(CAP - 100);
  });

  test("a first line full of escapes keeps as much as fits", () => {
    const [text, cut] = fitted(
      DrawnInputs.fit(
        "Write",
        { file_path: "/work/depot/a.json", content: '"'.repeat(CAP * 2) },
        CAP,
      ),
    );
    expect(cut).toEqual(["/content"]);
    expect(length(text)).toBeLessThanOrEqual(CAP);
    expect(length(JSON.parse(text).content)).toBeGreaterThan(
      Math.floor(CAP / 2) - 100,
    );
  });

  test("a todo list whose first item does not fit is not drawn", () => {
    const todos = [
      { content: "x".repeat(CAP), status: "pending", activeForm: "Doing" },
    ];
    expect(DrawnInputs.fit("TodoWrite", { todos }, CAP)).toBeNull();
  });

  test("a todo list keeps its first items", () => {
    const todos = Array.from({ length: 600 }, (_, n) => ({
      content: `Step ${n} ${"x".repeat(200)}`,
      status: "pending",
      activeForm: "Doing",
    }));
    const [text, cut] = fitted(DrawnInputs.fit("TodoWrite", { todos }, CAP));
    const kept = JSON.parse(text).todos;
    expect(cut).toEqual(["/todos"]);
    expect(kept).toEqual(todos.slice(0, kept.length));
    expect(length(text)).toBeLessThanOrEqual(CAP);
    expect(kept.length).toBeGreaterThan(100);
  });

  test("an input with no text to cut does not fit", () => {
    expect(
      DrawnInputs.fit("Edit", { file_path: "/x".repeat(CAP) }, CAP),
    ).toBeNull();
    expect(
      DrawnInputs.fit(
        "Write",
        { file_path: "/x".repeat(CAP), content: "a" },
        CAP,
      ),
    ).toBeNull();
  });

  // Not in the Python tests: the caller's input stays as it was, and a todo input without a list.
  test("the input given is not changed, and todos that are not a list do not fit", () => {
    const data = { file_path: "/work/depot/a.ts", content: numbered(5000) };
    const before = JSON.stringify(data);
    DrawnInputs.fit("Write", data, CAP);
    expect(JSON.stringify(data)).toBe(before);
    expect(DrawnInputs.fitTodos({ todos: "x".repeat(CAP) }, CAP)).toBeNull();
  });
});
