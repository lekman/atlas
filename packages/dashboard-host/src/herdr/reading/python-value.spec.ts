import { describe, expect, test } from "bun:test";
import { PythonValue } from "./python-value";

// Not in the Python tests: the Python rules the port reads JSON with.
describe("PythonValue", () => {
  test("truth as Python has it", () => {
    for (const value of [null, undefined, false, 0, "", [], {}])
      expect(PythonValue.truthy(value)).toBe(false);
    for (const value of [true, 1, -1, "0", [0], { a: null }])
      expect(PythonValue.truthy(value)).toBe(true);
  });

  test("an int includes True and False; a whole number does not", () => {
    expect(
      [3, -1, true, false, 1.5, "3", null].map((v) => PythonValue.isInt(v)),
    ).toEqual([true, true, true, true, false, false, false]);
    expect([3, true, 1.5].map((v) => PythonValue.isWholeNumber(v))).toEqual([
      true,
      false,
      false,
    ]);
  });

  test("a dict is a plain object", () => {
    expect([{}, [], null, "x"].map((v) => PythonValue.isDict(v))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  test("str and str(x or '') write None, True and False by name", () => {
    expect(
      [null, undefined, true, false, "t3", 7, 1.5].map((v) =>
        PythonValue.str(v),
      ),
    ).toEqual(["None", "None", "True", "False", "t3", "7", "1.5"]);
    expect([null, 0, "", [], 7, "x"].map((v) => PythonValue.text(v))).toEqual([
      "",
      "",
      "",
      "",
      "7",
      "x",
    ]);
  });

  test("get reads a dict's own keys and fails on anything else", () => {
    expect(PythonValue.get({ a: 1 }, "a")).toBe(1);
    expect(PythonValue.get({}, "constructor")).toBeUndefined();
    expect(() => PythonValue.get([1], "a")).toThrow(
      "'list' object has no attribute 'get'",
    );
    expect(() => PythonValue.get("x", "a")).toThrow(
      "'str' object has no attribute 'get'",
    );
    expect(() => PythonValue.get(null, "a")).toThrow(
      "'NoneType' object has no attribute 'get'",
    );
    expect(PythonValue.getOrEmpty({ a: "" }, "a")).toEqual({});
    expect(PythonValue.getOrEmpty({ a: { b: 1 } }, "a")).toEqual({ b: 1 });
  });

  test("iterate walks a list, a string's characters or a dict's keys", () => {
    expect(PythonValue.iterate([1, 2])).toEqual([1, 2]);
    expect(PythonValue.iterate("ab")).toEqual(["a", "b"]);
    expect(PythonValue.iterate({ a: 1 })).toEqual(["a"]);
    expect(() => PythonValue.iterate(5)).toThrow(
      "'int' object is not iterable",
    );
    expect(() => PythonValue.iterate(true)).toThrow(
      "'bool' object is not iterable",
    );
    expect(PythonValue.typeName(1.5)).toBe("float");
  });
});
