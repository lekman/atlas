import { describe, expect, test } from "bun:test";
import { PythonText } from "./python-text";
import { Fast } from "./tests/fast";

describe("PythonText", () => {
  test("counts an emoji as one character, as Python does", () => {
    expect(PythonText.length("ab")).toBe(2);
    expect(PythonText.length("a😀b")).toBe(3);
  });

  test("slices by code point with negative indices", () => {
    expect(PythonText.slice("a😀bc", 0, 2)).toBe("a😀");
    expect(PythonText.slice("a😀bc", -2)).toBe("bc");
    expect(PythonText.slice("abc", -10, 2)).toBe("ab");
    expect(PythonText.slice("abc", 2, 1)).toBe("");
    expect(PythonText.cut("depot", 3)).toBe("dep");
  });

  test("strips and splits on Python's whitespace", () => {
    expect(PythonText.strip("　 north \x1c")).toBe("north");
    expect(PythonText.stripStart("  a ")).toBe("a ");
    expect(PythonText.stripEnd("  a ")).toBe("  a");
    expect(PythonText.words("  a\tb\n c  ")).toEqual(["a", "b", "c"]);
    expect(PythonText.squash(" Kestrel   Freight\n")).toBe("Kestrel Freight");
  });

  test("splits lines as str.splitlines()", () => {
    expect(PythonText.splitLines("")).toEqual([]);
    expect(PythonText.splitLines("a\nb")).toEqual(["a", "b"]);
    expect(PythonText.splitLines("a\r\nb\n")).toEqual(["a", "b"]);
    expect(PythonText.splitLines("a\n\n")).toEqual(["a", ""]);
    expect(PythonText.splitLines("a b\rc")).toEqual(["a", "b", "c"]);
  });

  test("writes a value as str(value or '')", () => {
    expect(PythonText.of(null)).toBe("");
    expect(PythonText.of(0)).toBe("");
    expect(PythonText.of(false)).toBe("");
    expect(PythonText.of(true)).toBe("True");
    expect(PythonText.of(42)).toBe("42");
    expect(PythonText.of("x")).toBe("x");
  });

  test("folds case", () => {
    expect(PythonText.casefold("Straße")).toBe("strasse");
  });

  test("strips given characters at either or both ends, as str.strip(chars)", () => {
    expect(PythonText.stripOf("--a-b--", "-")).toBe("a-b");
    expect(PythonText.stripOf("//srv//", "/", "end")).toBe("//srv");
    expect(PythonText.stripOf(".-x.-", ".-", "start")).toBe("x.-");
    expect(PythonText.stripOf("----", "-")).toBe("");
  });

  test("strips a long run that does not reach the end in one pass", () => {
    const spaces = `${Fast.repeat(" ")}x`;
    expect(Fast.run(() => PythonText.strip(spaces))).toBe("x");
    expect(Fast.run(() => PythonText.stripEnd(spaces))).toBe(spaces);
    const slashes = `${Fast.repeat("/")}x`;
    expect(Fast.run(() => PythonText.stripOf(slashes, "/", "end"))).toBe(
      slashes,
    );
  });
});
