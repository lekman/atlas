import { PythonText } from "../../core/python-text";
import { InputTexts } from "./input-texts";

/** An input as indented JSON, and a JSON Pointer to each text it cut short. */
export type FittedInput = [string, string[]];

/**
 * The tool inputs the console's chat draws from their content: Edit and
 * MultiEdit as a diff, Write as the file it writes, and TodoWrite as a
 * checklist. Each needs its input as JSON that still parses, so these
 * inputs are sent whole up to a limit. A longer one keeps the start of each
 * long text, cut at a line break, and names each text it cut, so the chat
 * draws the part it has and says the rest was left out.
 */
export class DrawnInputs {
  /**
   * The input of an Edit, MultiEdit, Write or TodoWrite call as indented
   * JSON of at most `limit` characters, and a JSON Pointer to each text it
   * cut short. The texts share the room the rest of the input leaves, and
   * each keeps its start, cut at a line break. A TodoWrite list keeps its
   * first items. Null when the input cannot fit this way, such as an input
   * with no long text.
   */
  static fit(
    name: string,
    data: Record<string, unknown>,
    limit: number,
  ): FittedInput | null {
    const whole = InputTexts.asJson(data);
    if (PythonText.length(whole) <= limit) return [whole, []];
    if (name === "TodoWrite") return DrawnInputs.fitTodos(data, limit);
    const copy = structuredClone(data);
    const found = InputTexts.texts(name, copy);
    const originals = found.map(({ holder, key }) => holder[key] as string);
    for (const { holder, key } of found) holder[key] = "";
    const room = limit - PythonText.length(InputTexts.asJson(copy));
    if (found.length === 0 || room < 0) return null;
    const sizes = originals.map((text) => InputTexts.encoded(text));
    const shares = InputTexts.shares(sizes, room);
    const cut: string[] = [];
    found.forEach(({ pointer, holder, key }, i) => {
      const text = originals[i] ?? "";
      const size = sizes[i] ?? 0;
      const share = shares[i] ?? 0;
      holder[key] = size <= share ? text : InputTexts.cutAtLine(text, share);
      if (size > share) cut.push(pointer);
    });
    return [InputTexts.asJson(copy), cut];
  }

  /**
   * A TodoWrite input with as many of its items, from the first, as fit in
   * `limit` characters. Null when not even the first fits, since an empty
   * list would read as one the agent cleared.
   */
  static fitTodos(
    data: Record<string, unknown>,
    limit: number,
  ): FittedInput | null {
    const todos = data.todos;
    if (!Array.isArray(todos)) return null;
    const kept = (count: number) =>
      InputTexts.asJson({ ...data, todos: todos.slice(0, count) });
    let low = 0;
    let high = todos.length;
    while (low < high) {
      const middle = Math.floor((low + high + 1) / 2);
      if (PythonText.length(kept(middle)) <= limit) low = middle;
      else high = middle - 1;
    }
    return low ? [kept(low), ["/todos"]] : null;
  }
}
