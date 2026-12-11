import { PythonText } from "../../../core/python-text";
import { ROW } from "../types";
import { PERMISSION } from "./older-screens";

/** A permission prompt as Claude Code 2.1 drew it: Tab on No opens it for words, Enter picks a row (test_herdr_ask.py's FakePermission). */
export class FakePermission {
  amended = false;
  cursor = 0;
  picked: number | null = null;
  words = "";
  readonly pressed: string[] = [];

  screen(): string {
    if (this.picked !== null) return "❯ \n";
    const text = this.amended
      ? PERMISSION.replace(
          "   4. No",
          "   4. No, and tell Claude what to do differently",
        )
      : PERMISSION;
    const lines = PythonText.splitLines(text);
    const rows = lines.flatMap((line, i) => (ROW.test(line) ? [i] : []));
    rows.forEach((i, n) => {
      const bare = PythonText.strip(lines[i] ?? "").replace(/^[❯ ]+/u, "");
      lines[i] = (n === this.cursor ? " ❯ " : "   ") + bare;
    });
    return `${lines.join("\n")}\n`;
  }

  /** `hc` as the prompt's terminal answers it. */
  hc(args: string[]): string {
    if (args[0] === "read") return this.screen();
    if (args[0] === "keys") {
      for (const key of args.slice(2)) {
        this.pressed.push(key);
        if (key === "up" || key === "down")
          this.cursor = Math.max(
            0,
            Math.min(3, this.cursor + (key === "down" ? 1 : -1)),
          );
        else if (key === "tab" && this.cursor === 3) this.amended = true;
        else if (key === "enter") this.picked = this.cursor;
      }
    } else if (args[0] === "send") {
      this.pressed.push(`type:${args[3]}`);
      this.words = args[3] ?? "";
      this.picked = this.cursor;
    }
    return "";
  }
}
