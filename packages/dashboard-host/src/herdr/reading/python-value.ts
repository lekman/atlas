/** A JSON object, as Python's `dict` holds one. */
export type JsonObject = Record<string, unknown>;

/**
 * JSON values read with Python's rules, for code ported from the Python
 * host: what is true, what is an int, what `str()` writes, and what fails
 * where Python raised.
 */
export class PythonValue {
  /** Python's truth: None, False, 0, "", [] and {} are false. */
  static truthy(value: unknown): boolean {
    if (Array.isArray(value)) return value.length > 0;
    if (PythonValue.isDict(value)) return Object.keys(value).length > 0;
    return Boolean(value);
  }

  /** `isinstance(value, dict)`: a plain object, not an array and not null. */
  static isDict(value: unknown): value is JsonObject {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /** `isinstance(value, int)`, which is true for True and False too. A whole float from JSON reads as an int here. */
  static isInt(value: unknown): value is number | boolean {
    return (
      typeof value === "boolean" ||
      (typeof value === "number" && Number.isInteger(value))
    );
  }

  /** `isinstance(value, int) and not isinstance(value, bool)`. */
  static isWholeNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value);
  }

  /** `str(value)` for a JSON value: None, True and False by their Python names. */
  static str(value: unknown): string {
    if (value === null || value === undefined) return "None";
    if (value === true) return "True";
    if (value === false) return "False";
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    return JSON.stringify(value);
  }

  /** `str(value or "")`: "" for anything Python calls false, else `str(value)`. */
  static text(value: unknown): string {
    return PythonValue.truthy(value) ? PythonValue.str(value) : "";
  }

  /** `value.get(key)`, where Python raised AttributeError for anything but a dict. */
  static get(value: unknown, key: string): unknown {
    if (!PythonValue.isDict(value))
      throw new TypeError(
        `'${PythonValue.typeName(value)}' object has no attribute 'get'`,
      );
    return Object.hasOwn(value, key) ? value[key] : undefined;
  }

  /** `value.get(key) or {}` on a dict: the value when it is true, else an empty object. */
  static getOrEmpty(value: unknown, key: string): unknown {
    const found = PythonValue.get(value, key);
    return PythonValue.truthy(found) ? found : {};
  }

  /** What `for item in value` walks: a list's items, a string's characters, a dict's keys. Raises for anything else. */
  static iterate(value: unknown): unknown[] {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") return Array.from(value);
    if (PythonValue.isDict(value)) return Object.keys(value);
    throw new TypeError(
      `'${PythonValue.typeName(value)}' object is not iterable`,
    );
  }

  /** Python's name for a JSON value's type. */
  static typeName(value: unknown): string {
    if (value === null || value === undefined) return "NoneType";
    if (typeof value === "boolean") return "bool";
    if (typeof value === "number")
      return Number.isInteger(value) ? "int" : "float";
    if (typeof value === "string") return "str";
    return Array.isArray(value) ? "list" : "dict";
  }
}
