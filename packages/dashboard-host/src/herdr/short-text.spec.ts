import { describe, expect, test } from "bun:test";
import { PythonText } from "../core/python-text";
import { ShortText, TEXT_MAX } from "./short-text";

// Ported from test_herdr.py ShortEnds.
describe("ShortEnds", () => {
  test("keeps the end of a long message", () => {
    const text = `start ${"x".repeat(5000)} Do: 1. merge it`;
    const cut = ShortText.ends(text, 400);
    expect(cut.startsWith("start")).toBe(true);
    expect(cut.endsWith("Do: 1. merge it")).toBe(true);
    expect(PythonText.length(cut)).toBeLessThanOrEqual(400);
  });

  test("short text stays", () => {
    expect(ShortText.ends("hello", 400)).toBe("hello");
  });
});

// Not in the Python tests: `short`, and both on what is not text.
describe("Short", () => {
  test("cuts to the limit with an ellipsis as its last character", () => {
    const text = ShortText.short("x".repeat(5000));
    expect(PythonText.length(text)).toBe(TEXT_MAX);
    expect(text.endsWith("…")).toBe(true);
    expect(ShortText.short("hello", 5)).toBe("hello");
  });

  test("counts an emoji as one character, as Python does", () => {
    expect(ShortText.short("😀😀😀", 2)).toBe("😀…");
  });

  test("anything but text is empty", () => {
    expect(ShortText.short(null)).toBe("");
    expect(ShortText.ends(42)).toBe("");
  });
});
