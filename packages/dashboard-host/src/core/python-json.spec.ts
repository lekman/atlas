import { describe, expect, test } from "bun:test";
import { PythonJson } from "./python-json";

describe("PythonJson", () => {
  test("writes json.dumps' separators and escapes", () => {
    expect(PythonJson.dumps({ ok: true, n: [1, null, "a"] })).toBe(
      '{"ok": true, "n": [1, null, "a"]}',
    );
    expect(PythonJson.dumps("Åre · 😀\x7f")).toBe(
      '"\\u00c5re \\u00b7 \\ud83d\\ude00\\u007f"',
    );
    expect(PythonJson.dumps({ a: undefined, b: 1 })).toBe('{"b": 1}');
    expect(PythonJson.dumps([])).toBe("[]");
    expect(PythonJson.dumps({})).toBe("{}");
    expect(PythonJson.dumps(Number.NaN)).toBe("NaN");
  });

  test("indents with characters past ASCII kept", () => {
    expect(PythonJson.indented({ a: ["Å"] })).toBe(
      '{\n  "a": [\n    "Å"\n  ]\n}',
    );
  });

  test("measures a text inside JSON by code point", () => {
    expect(PythonJson.encodedLength('a"\n😀')).toBe(6);
  });
});
