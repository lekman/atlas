import { describe, expect, it } from "bun:test";

import { Lines } from "./lines";

describe("Lines.message", () => {
  it("keeps the line breaks inside, as plain new lines, and trims the ends", () => {
    expect(Lines.message("  first\r\nsecond\rthird\n")).toBe(
      "first\nsecond\nthird",
    );
    expect(Lines.message(" \n  ")).toBe("");
  });
});

describe("Lines.sendsOnEnter", () => {
  const press = (more: Partial<Parameters<typeof Lines.sendsOnEnter>[0]>) =>
    Lines.sendsOnEnter({
      key: "Enter",
      shiftKey: false,
      isComposing: false,
      keyCode: 13,
      ...more,
    });

  it("sends on Enter, and adds a line on Shift+Enter", () => {
    expect(press({})).toBe(true);
    expect(press({ shiftKey: true })).toBe(false);
    expect(press({ key: "a", keyCode: 65 })).toBe(false);
  });

  it("never sends while an input method is composing", () => {
    expect(press({ isComposing: true })).toBe(false);
    expect(press({ keyCode: 229 })).toBe(false);
  });
});
