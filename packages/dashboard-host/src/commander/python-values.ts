/** A JSON object, as Python's dict. */
export type PythonDict = Record<string, unknown>;

/**
 * Python's rules for the values a JSON answer holds: truth, `str(x)`,
 * `d.get(k)`, `d[k]` and iteration, with the errors Python raised, so the
 * text an error carries reads as it did from the Python host.
 */
export class PythonValues {
  /** `bool(value)`: None, False, 0, "", [] and {} are false. */
  static truthy(value: unknown): boolean {
    if (value === null || value === undefined || value === false) return false;
    if (value === 0 || value === "") return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  }

  /** `a or b or ...`: the first true value, or the last one. */
  static either(...values: unknown[]): unknown {
    for (const value of values) if (PythonValues.truthy(value)) return value;
    return values.at(-1) ?? null;
  }

  /** `isinstance(value, dict)`: a plain object, not an array and not null. */
  static isDict(value: unknown): value is PythonDict {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /** `str(value)`. A float that is whole is written without ".0", as JavaScript has one number type. */
  static str(value: unknown): string {
    if (typeof value === "string") return value;
    return PythonValues.repr(value);
  }

  /** `str(value or "")`: "" for anything false. */
  static text(value: unknown): string {
    return PythonValues.truthy(value) ? PythonValues.str(value) : "";
  }

  /** `repr(value)`, for the values JSON holds. */
  static repr(value: unknown): string {
    if (value === null || value === undefined) return "None";
    if (value === true) return "True";
    if (value === false) return "False";
    if (typeof value === "number") return PythonValues.number(value);
    if (typeof value === "string") return PythonValues.quote(value);
    if (Array.isArray(value))
      return `[${value.map((item) => PythonValues.repr(item)).join(", ")}]`;
    if (typeof value === "object") {
      const parts = Object.entries(value).map(
        ([key, item]) =>
          `${PythonValues.quote(key)}: ${PythonValues.repr(item)}`,
      );
      return `{${parts.join(", ")}}`;
    }
    return String(value);
  }

  /** Python's name for the value's type, as its errors give it. */
  static typeName(value: unknown): string {
    if (value === null || value === undefined) return "NoneType";
    if (typeof value === "boolean") return "bool";
    if (typeof value === "number")
      return Number.isInteger(value) ? "int" : "float";
    if (typeof value === "string") return "str";
    return Array.isArray(value) ? "list" : "dict";
  }

  /** `value.get(key)`: None when the key is missing; an AttributeError's words when the value is no dict. */
  static get(value: unknown, key: string): unknown {
    if (!PythonValues.isDict(value))
      throw new Error(
        `'${PythonValues.typeName(value)}' object has no attribute 'get'`,
      );
    return Object.hasOwn(value, key) ? (value[key] ?? null) : null;
  }

  /** `value[key]`: a KeyError's words (the key, quoted) when it is missing. */
  static item(value: unknown, key: string): unknown {
    if (!PythonValues.isDict(value))
      throw new Error(
        `'${PythonValues.typeName(value)}' object is not subscriptable`,
      );
    if (!Object.hasOwn(value, key)) throw new Error(PythonValues.quote(key));
    return value[key] ?? null;
  }

  /** Whether a dict has the key (`key in value`). */
  static has(value: PythonDict, key: string): boolean {
    return Object.hasOwn(value, key);
  }

  /** `for x in value`: a list's items, a dict's keys, a string's characters. */
  static iterate(value: unknown): unknown[] {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") return Array.from(value);
    if (PythonValues.isDict(value)) return Object.keys(value);
    throw new Error(`'${PythonValues.typeName(value)}' object is not iterable`);
  }

  /** `value or []` iterated: nothing for a false value. */
  static items(value: unknown): unknown[] {
    return PythonValues.truthy(value) ? PythonValues.iterate(value) : [];
  }

  /** `value[n]` of a list, `None`-safe: the item, or an IndexError's words. */
  static at(value: unknown[], index: number): unknown {
    if (index >= value.length) throw new Error("list index out of range");
    return value[index] ?? null;
  }

  private static number(value: number): string {
    if (Number.isNaN(value)) return "nan";
    if (!Number.isFinite(value)) return value > 0 ? "inf" : "-inf";
    return String(value);
  }

  private static quote(text: string): string {
    const double = text.includes("'") && !text.includes('"');
    const mark = double ? '"' : "'";
    const body = text
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/\r/g, "\\r")
      .replace(/\t/g, "\\t");
    return mark + (double ? body : body.replace(/'/g, "\\'")) + mark;
  }
}
