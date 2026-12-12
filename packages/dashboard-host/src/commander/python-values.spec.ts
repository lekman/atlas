import { describe, expect, test } from "bun:test";
import { PythonValues } from "./python-values";

describe("PythonValues", () => {
  test("counts None, False, 0, empty text, lists and dicts as false", () => {
    for (const value of [null, undefined, false, 0, "", [], {}])
      expect(PythonValues.truthy(value)).toBe(false);
    for (const value of [true, 1, "x", [0], { a: null }])
      expect(PythonValues.truthy(value)).toBe(true);
  });

  test("writes values as str() does", () => {
    expect(PythonValues.str("Halcyon")).toBe("Halcyon");
    expect(PythonValues.str(null)).toBe("None");
    expect(PythonValues.str(true)).toBe("True");
    expect(PythonValues.str(7)).toBe("7");
    expect(PythonValues.str(["a", 1, null])).toBe("['a', 1, None]");
    expect(PythonValues.str({ "it's": 'a "b"' })).toBe(`{"it's": 'a "b"'}`);
    expect(PythonValues.text(0)).toBe("");
    expect(PythonValues.text(false)).toBe("");
    expect(PythonValues.text(5)).toBe("5");
  });

  test("gets as dict.get does, and fails as Python fails on anything else", () => {
    expect(PythonValues.get({ a: 1 }, "a")).toBe(1);
    expect(PythonValues.get({ a: 1 }, "constructor")).toBeNull();
    expect(() => PythonValues.get("text", "a")).toThrow(
      "'str' object has no attribute 'get'",
    );
    expect(() => PythonValues.get(null, "a")).toThrow(
      "'NoneType' object has no attribute 'get'",
    );
    expect(() => PythonValues.item({}, "revision")).toThrow("'revision'");
  });

  test("iterates a list, a dict's keys and a string's characters", () => {
    expect(PythonValues.iterate([1, 2])).toEqual([1, 2]);
    expect(PythonValues.iterate({ a: 1, b: 2 })).toEqual(["a", "b"]);
    expect(PythonValues.iterate("ab")).toEqual(["a", "b"]);
    expect(() => PythonValues.iterate(3)).toThrow(
      "'int' object is not iterable",
    );
    expect(PythonValues.items(null)).toEqual([]);
    expect(() => PythonValues.at([], 0)).toThrow("list index out of range");
  });

  test("picks the first true value, or the last", () => {
    expect(PythonValues.either("", [], "x")).toBe("x");
    expect(PythonValues.either(null, {})).toEqual({});
    expect(PythonValues.either()).toBeNull();
  });
});
