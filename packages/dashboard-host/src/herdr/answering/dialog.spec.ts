import { describe, expect, test } from "bun:test";
import { Dialog } from "./dialog";
import type { DialogRow } from "./types";

const row = (index: number, cursor = false, box = false): DialogRow => ({
  index,
  label: `Row ${index}`,
  checked: false,
  cursor,
  box,
  description: "",
});

describe("Dialog", () => {
  test("no dialog is kind none with no headers", () => {
    const none = Dialog.none();
    expect([none.kind, none.tabs, none.question, none.headers]).toEqual([
      "none",
      0,
      "",
      null,
    ]);
  });

  test("the cursor is on its row, on Next past the rows, or 0", () => {
    const rows = [row(0), row(1, true), row(2)];
    expect(new Dialog("question", 0, "Q", rows, null, []).cursor).toBe(1);
    const next = { cursor: true, label: "Next" };
    expect(new Dialog("question", 0, "Q", rows, next, []).cursor).toBe(3);
    expect(new Dialog("question", 0, "Q", [row(0)], null, []).cursor).toBe(0);
  });

  test("a question with boxes is multi-select", () => {
    expect(new Dialog("question", 0, "Q", [row(0)], null, []).multi).toBe(
      false,
    );
    expect(
      new Dialog("question", 0, "Q", [row(0, false, true)], null, []).multi,
    ).toBe(true);
  });

  test("a row by index, negative from the end, and Python's IndexError past the end", () => {
    const dialog = new Dialog("question", 0, "Q", [row(0), row(1)], null, []);
    expect(dialog.row(-1).index).toBe(1);
    expect(() => dialog.row(2)).toThrow("list index out of range");
  });
});
