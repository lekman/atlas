import { describe, expect, test } from "bun:test";
import { PythonLooseValues } from "./python-loose-values";

describe("PythonLooseValues", () => {
  test("repr writes Python's quotes and escapes (values checked against python3)", () => {
    expect(PythonLooseValues.repr("it's")).toBe(`"it's"`);
    expect(PythonLooseValues.repr('a"b')).toBe(`'a"b'`);
    expect(PythonLooseValues.repr("x​y\n")).toBe("'x\\u200by\\n'");
    expect(PythonLooseValues.repr(`both ' and "`)).toBe(`'both \\' and "'`);
    expect(PythonLooseValues.repr("North gate")).toBe("'North gate'");
    expect(PythonLooseValues.repr("tab\there\\")).toBe("'tab\\there\\\\'");
  });

  test("truth as Python has it", () => {
    for (const value of [null, undefined, false, 0, "", [], {}])
      expect(PythonLooseValues.truthy(value)).toBe(false);
    for (const value of [true, 1, "x", [0], { a: 1 }])
      expect(PythonLooseValues.truthy(value)).toBe(true);
  });

  test("get on a dict, and Python's AttributeError on anything else", () => {
    expect(PythonLooseValues.get({ state: "idle" }, "state")).toBe("idle");
    expect(() => PythonLooseValues.get([1], "state")).toThrow(
      "'list' object has no attribute 'get'",
    );
    expect(() => PythonLooseValues.get("x", "state")).toThrow(
      "'str' object has no attribute 'get'",
    );
  });

  test("iterate a list, a string or a dict's keys; a number cannot be iterated", () => {
    expect(PythonLooseValues.iterate([1, 2])).toEqual([1, 2]);
    expect(PythonLooseValues.iterate("ab")).toEqual(["a", "b"]);
    expect(PythonLooseValues.iterate({ a: 1 })).toEqual(["a"]);
    expect(() => PythonLooseValues.iterate(2.5)).toThrow(
      "'float' object is not iterable",
    );
    expect(() => PythonLooseValues.iterate(true)).toThrow(
      "'bool' object is not iterable",
    );
  });

  test("the names of Python's types", () => {
    expect(
      [null, true, 3, 3.5, "x", [], {}].map((v) =>
        PythonLooseValues.typeName(v),
      ),
    ).toEqual(["NoneType", "bool", "int", "float", "str", "list", "dict"]);
  });
});
