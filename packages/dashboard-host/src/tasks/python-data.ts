/** A JSON object, as Python's dict. */
export type Dict = Record<string, unknown>;

/**
 * Python's rules for the JSON values the task database and Jira answer
 * with: truth, `str(x)`, `d.get(k)`, `d[k]` and iteration. A failure throws
 * an Error named as Python's exception was (KeyError, AttributeError,
 * TypeError) with Python's words, because the page shows `str(ex)` and the
 * Jira script reports `type(ex).__name__`.
 */
export class PythonData {
  /** An Error named as Python's exception, with its `str(ex)`. */
  static error(name: string, message: string): Error {
    const error = new Error(message);
    error.name = name;
    return error;
  }

  /** `isinstance(value, dict)`. */
  static isDict(value: unknown): value is Dict {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /** `bool(value)`. */
  static truthy(value: unknown): boolean {
    if (value === null || value === undefined || value === false) return false;
    if (value === 0 || value === "") return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  }

  /** `value or fallback`. */
  static or(value: unknown, fallback: unknown): unknown {
    return PythonData.truthy(value) ? value : fallback;
  }

  /** Python's name for the value's type. */
  static typeName(value: unknown): string {
    if (value === null || value === undefined) return "NoneType";
    if (typeof value === "boolean") return "bool";
    if (typeof value === "number")
      return Number.isInteger(value) ? "int" : "float";
    if (typeof value === "string") return "str";
    return Array.isArray(value) ? "list" : "dict";
  }

  /** `value.get(key, fallback)`: the fallback only when the key is missing. */
  static get(value: unknown, key: string, fallback: unknown = null): unknown {
    if (!PythonData.isDict(value))
      throw PythonData.error(
        "AttributeError",
        `'${PythonData.typeName(value)}' object has no attribute 'get'`,
      );
    return Object.hasOwn(value, key) ? (value[key] ?? null) : fallback;
  }

  /** `value[key]`: a KeyError ("'key'") when it is missing. */
  static item(value: unknown, key: string): unknown {
    if (typeof value === "string")
      throw PythonData.error("TypeError", "string indices must be integers");
    if (Array.isArray(value))
      throw PythonData.error(
        "TypeError",
        "list indices must be integers or slices, not str",
      );
    if (!PythonData.isDict(value))
      throw PythonData.error(
        "TypeError",
        `'${PythonData.typeName(value)}' object is not subscriptable`,
      );
    if (!Object.hasOwn(value, key))
      throw PythonData.error("KeyError", PythonData.repr(key));
    return value[key] ?? null;
  }

  /** `value.items()` of a dict. */
  static entries(value: unknown): [string, unknown][] {
    if (!PythonData.isDict(value))
      throw PythonData.error(
        "AttributeError",
        `'${PythonData.typeName(value)}' object has no attribute 'items'`,
      );
    return Object.entries(value);
  }

  /** `for x in value`: a list's items, a dict's keys, a string's characters. */
  static iterate(value: unknown): unknown[] {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") return Array.from(value);
    if (PythonData.isDict(value)) return Object.keys(value);
    throw PythonData.error(
      "TypeError",
      `'${PythonData.typeName(value)}' object is not iterable`,
    );
  }

  /** `str(value)`. */
  static str(value: unknown): string {
    return typeof value === "string" ? value : PythonData.repr(value);
  }

  /** `repr(value)`, for the values JSON holds. */
  static repr(value: unknown): string {
    if (value === null || value === undefined) return "None";
    if (typeof value === "boolean") return value ? "True" : "False";
    if (typeof value === "number") return String(value);
    if (typeof value === "string") {
      const double = value.includes("'") && !value.includes('"');
      const body = value
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/\t/g, "\\t");
      return double ? `"${body}"` : `'${body.replace(/'/g, "\\'")}'`;
    }
    if (Array.isArray(value))
      return `[${value.map((item) => PythonData.repr(item)).join(", ")}]`;
    const parts = Object.entries(value as Dict).map(
      ([key, item]) => `${PythonData.repr(key)}: ${PythonData.repr(item)}`,
    );
    return `{${parts.join(", ")}}`;
  }
}
