/** Characters Python's `str.isprintable()` refuses, which `repr` writes as escapes. */
const UNPRINTABLE = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Zs}]/u;
const NAMED: Record<string, string> = {
  "\\": "\\\\",
  "\n": "\\n",
  "\r": "\\r",
  "\t": "\\t",
};

/**
 * Python's handling of loosely typed values, for code ported from the
 * Python host: what counts as true, `dict.get` on a value that may be no
 * dict, iterating whatever a JSON field holds, and `repr` of a string, which
 * error messages quote with `%r`.
 */
export class PythonLooseValues {
  /** Python's truth: None, False, 0, "", [] and {} are false. */
  static truthy(value: unknown): boolean {
    if (value === null || value === undefined || value === false) return false;
    if (value === 0 || value === "") return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  }

  /** Whether the value is what Python's json makes a dict. */
  static isDict(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  /** `value.get(key)`: a dict's field, or Python's AttributeError for anything else. */
  static get(value: unknown, key: string): unknown {
    if (PythonLooseValues.isDict(value)) return value[key];
    throw new TypeError(
      `'${PythonLooseValues.typeName(value)}' object has no attribute 'get'`,
    );
  }

  /** `for item in value`: a list's items, a string's characters, a dict's keys; a number or bool cannot be iterated. */
  static iterate(value: unknown): unknown[] {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") return Array.from(value);
    if (PythonLooseValues.isDict(value)) return Object.keys(value);
    throw new TypeError(
      `'${PythonLooseValues.typeName(value)}' object is not iterable`,
    );
  }

  /** The name Python gives a JSON value's type. */
  static typeName(value: unknown): string {
    if (value === null || value === undefined) return "NoneType";
    if (typeof value === "boolean") return "bool";
    if (typeof value === "number")
      return Number.isInteger(value) ? "int" : "float";
    if (typeof value === "string") return "str";
    return Array.isArray(value) ? "list" : "dict";
  }

  /** `repr(text)`: single quotes unless the text holds a single quote and no double quote, with Python's escapes. */
  static repr(text: string): string {
    const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
    let out = "";
    for (const character of text) {
      const named = NAMED[character];
      if (named) out += named;
      else if (character === quote) out += `\\${quote}`;
      else if (character !== " " && UNPRINTABLE.test(character))
        out += PythonLooseValues.escape(character.codePointAt(0) ?? 0);
      else out += character;
    }
    return `${quote}${out}${quote}`;
  }

  /** `\xNN`, `\uNNNN` or `\UNNNNNNNN`, as `repr` writes a character it cannot print. */
  private static escape(code: number): string {
    const hex = code.toString(16);
    if (code <= 0xff) return `\\x${hex.padStart(2, "0")}`;
    if (code <= 0xffff) return `\\u${hex.padStart(4, "0")}`;
    return `\\U${hex.padStart(8, "0")}`;
  }
}
