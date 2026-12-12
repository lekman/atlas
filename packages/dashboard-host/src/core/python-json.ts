import { PythonText } from "./python-text";

/** Characters Python's json.dumps escapes by default: anything outside space to tilde. */
const NOT_ASCII = /[^\x20-\x7e]/g;

/**
 * JSON written as Python's `json.dumps` writes it, so text the host sends
 * reads the same as it did from the Python host. One difference cannot be
 * kept: JavaScript has one number type, so a whole float such as 1.0 is
 * written as 1.
 */
export class PythonJson {
  /** `json.dumps(value)`: ", " and ": " between parts, and every character past ASCII escaped. */
  static dumps(value: unknown): string {
    if (value === null || value === undefined) return "null";
    if (typeof value === "string")
      return PythonJson.ascii(JSON.stringify(value));
    if (typeof value === "number") return PythonJson.number(value);
    if (typeof value === "boolean") return value ? "true" : "false";
    if (Array.isArray(value))
      return `[${value.map((item) => PythonJson.dumps(item)).join(", ")}]`;
    if (typeof value === "object") {
      const parts = Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .map(
          ([key, item]) =>
            `${PythonJson.ascii(JSON.stringify(key))}: ${PythonJson.dumps(item)}`,
        );
      return `{${parts.join(", ")}}`;
    }
    return "null";
  }

  /** `json.dumps(value, indent=2, ensure_ascii=False)`: indented, with characters past ASCII as they are. */
  static indented(value: unknown): string {
    return JSON.stringify(value, null, 2) ?? "null";
  }

  /** How many characters, as Python counts them, a text takes inside JSON with its escapes and without its quotes. */
  static encodedLength(text: string): number {
    return PythonText.length(JSON.stringify(text)) - 2;
  }

  private static ascii(json: string): string {
    return json.replace(
      NOT_ASCII,
      (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
    );
  }

  private static number(value: number): string {
    if (Number.isNaN(value)) return "NaN";
    if (!Number.isFinite(value)) return value > 0 ? "Infinity" : "-Infinity";
    return JSON.stringify(value);
  }
}
