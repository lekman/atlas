import { describe, expect, test } from "bun:test";
import { PythonData } from "./python-data";

const failure = (work: () => unknown) => {
  try {
    work();
  } catch (error) {
    return `${(error as Error).name}: ${(error as Error).message}`;
  }
  return "no error";
};

describe("PythonData", () => {
  test("follows Python's truth", () => {
    for (const value of [null, false, 0, "", [], {}])
      expect(PythonData.truthy(value)).toBe(false);
    for (const value of [true, 1, "x", [0], { a: 1 }])
      expect(PythonData.truthy(value)).toBe(true);
    expect(PythonData.or("", "Dashboard")).toBe("Dashboard");
  });

  test("gets a key, with a fallback only when it is missing", () => {
    expect(PythonData.get({ a: null }, "a", [])).toBeNull();
    expect(PythonData.get({}, "a", [])).toEqual([]);
    expect(failure(() => PythonData.get("text", "a"))).toBe(
      "AttributeError: 'str' object has no attribute 'get'",
    );
  });

  test("raises Python's errors for a missing key or a value that is no dict", () => {
    expect(failure(() => PythonData.item({}, "revision"))).toBe(
      "KeyError: 'revision'",
    );
    expect(failure(() => PythonData.item("x", "id"))).toBe(
      "TypeError: string indices must be integers",
    );
    expect(failure(() => PythonData.item(null, "id"))).toBe(
      "TypeError: 'NoneType' object is not subscriptable",
    );
    expect(failure(() => PythonData.iterate(5))).toBe(
      "TypeError: 'int' object is not iterable",
    );
    expect(failure(() => PythonData.entries([]))).toBe(
      "AttributeError: 'list' object has no attribute 'items'",
    );
  });

  test("iterates and writes values as Python does", () => {
    expect(PythonData.iterate("ab")).toEqual(["a", "b"]);
    expect(PythonData.iterate({ a: 1 })).toEqual(["a"]);
    expect(PythonData.str(true)).toBe("True");
    expect(PythonData.str(null)).toBe("None");
    expect(PythonData.str([1, "it's", { k: false }])).toBe(
      `[1, "it's", {'k': False}]`,
    );
  });
});
