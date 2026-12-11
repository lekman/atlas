import { PythonJson } from "../../core/python-json";
import { PythonValue } from "./python-value";
import type { InputText } from "./types";

/** The long texts of a drawn tool input, and how each is cut to fit its share of the room. */
export class InputTexts {
  /** An input as the chat receives it: indented JSON. */
  static asJson(data: unknown): string {
    return PythonJson.indented(data);
  }

  /** How many characters a text takes inside the JSON, with its escapes and without its quotes. */
  static encoded(text: string): number {
    return PythonJson.encodedLength(text);
  }

  /** The long texts of an input, which may be cut: a JSON Pointer to each, the object that holds it, and its key. */
  static texts(name: string, data: Record<string, unknown>): InputText[] {
    if (name === "Write")
      return typeof data.content === "string"
        ? [{ pointer: "/content", holder: data, key: "content" }]
        : [];
    let holders: [string, Record<string, unknown>][];
    if (name === "Edit") holders = [["", data]];
    else if (name === "MultiEdit" && Array.isArray(data.edits))
      holders = data.edits.flatMap(
        (edit: unknown, n: number): [string, Record<string, unknown>][] =>
          PythonValue.isDict(edit) ? [[`/edits/${n}`, edit]] : [],
      );
    else return [];
    return holders.flatMap(([at, holder]) =>
      ["old_string", "new_string"]
        .filter((key) => typeof holder[key] === "string")
        .map((key) => ({ pointer: `${at}/${key}`, holder, key })),
    );
  }

  /** The room each text gets: an equal share, where a text shorter than its share leaves the rest to the longer ones. */
  static shares(sizes: readonly number[], room: number): number[] {
    const out = sizes.map(() => 0);
    let left = room;
    let count = sizes.length;
    const order = sizes
      .map((_, i) => i)
      .sort((a, b) => (sizes[a] ?? 0) - (sizes[b] ?? 0));
    for (const i of order) {
      out[i] = Math.min(sizes[i] ?? 0, Math.floor(left / count));
      left -= out[i] ?? 0;
      count -= 1;
    }
    return out;
  }

  /**
   * The longest start of a text that ends with a line break and takes at
   * most `room` characters as JSON. When even its first line takes more,
   * that line is cut where the room ends.
   */
  static cutAtLine(text: string, room: number): string {
    let kept = 0;
    let end = 0;
    // Line breaks are single UTF-16 units, so cutting at one never splits a character.
    while (end < text.length) {
      const found = text.indexOf("\n", end);
      const stop = found < 0 ? text.length : found + 1;
      const size = InputTexts.encoded(text.slice(end, stop));
      if (kept + size > room) break;
      kept += size;
      end = stop;
    }
    if (end) return text.slice(0, end);
    const points = Array.from(text);
    let low = 0;
    let high = Math.min(points.length, Math.max(0, room));
    while (low < high) {
      const middle = Math.floor((low + high + 1) / 2);
      if (InputTexts.encoded(points.slice(0, middle).join("")) <= room)
        low = middle;
      else high = middle - 1;
    }
    return points.slice(0, low).join("");
  }
}
