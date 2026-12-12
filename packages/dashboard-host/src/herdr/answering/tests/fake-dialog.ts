import type { FakeQuestion } from "./fake-question";
import { RULE } from "./older-screens";

/** A row a single-select question picked: an option's index, or its Other row. */
type Single = number | "other" | null;
/** A ticked row of a multi-select question: an option's index, or its Other row. */
type Ticked = number | "other";

/**
 * Claude Code's AskUserQuestion dialog as the probe showed it, drawn as text
 * and driven by keys (test_herdr_ask.py's FakeDialog): Enter picks a
 * single-select row and moves on, toggles a multi-select row in place,
 * typing into the Other row of a multi-select question ticks it and the
 * Enter after it unticks it, Ctrl+U empties the row, and Left and Right move
 * between tabs and stop at either end.
 */
export class FakeDialog {
  tab = 0;
  cursor: number[];
  checked: Set<Ticked>[];
  single: Single[];
  other: string[];
  reviewCursor = 0;
  result: string[][] | null = null;
  readonly pressed: string[] = [];

  constructor(readonly questions: FakeQuestion[]) {
    this.cursor = questions.map(() => 0);
    this.checked = questions.map(() => new Set<Ticked>());
    this.single = questions.map(() => null);
    this.other = questions.map(() => "");
  }

  get tabs(): boolean {
    return this.questions.length > 1 || this.question(0).multiSelect;
  }

  question(i: number): FakeQuestion {
    const found = this.questions[i];
    if (!found) throw new RangeError("list index out of range");
    return found;
  }

  rows(q: number): number {
    return (
      this.question(q).options.length + (this.question(q).multiSelect ? 2 : 1)
    );
  }

  screen(): string {
    if (this.result !== null) return "⏺ Answered\n❯ \n";
    const lines = [RULE];
    if (this.tabs) {
      const names = this.questions.map((q, i) => {
        const marked =
          this.checked[i]?.size || this.single[i] !== null || this.other[i];
        return `${marked ? "☒" : "☐"} ${q.header}`;
      });
      lines.push(`←  ${names.join("  ")}  ✔ Submit  →`);
    } else lines.push(` ☐ ${this.question(0).header}`);
    if (this.tab === this.questions.length) {
      lines.push("Review your answers");
      this.questions.forEach((q, i) => {
        lines.push(` ● ${q.question}`, `   → ${this.answer(i).join(", ")}`);
      });
      lines.push(
        `${this.reviewCursor === 0 ? "❯" : " "} 1. Submit answers`,
        `${this.reviewCursor === 1 ? "❯" : " "} 2. Cancel`,
        `${RULE} probe ─`,
      );
      return `${lines.join("\n")}\n`;
    }
    this.questionLines(lines);
    return `${lines.join("\n")}\n`;
  }

  private questionLines(lines: string[]): void {
    const q = this.question(this.tab);
    const at = this.cursor[this.tab];
    // A long question, as Claude Code 2.1 drew one: a blank line, then wrapped lines behind a bar.
    if (q.width)
      lines.push("", ...(q.wrapped ?? []).map((part) => `│ ${part}`), "");
    else lines.push(q.question);
    q.options.forEach((option, n) => {
      const mark = at === n ? "❯" : " ";
      if (q.multiSelect) {
        const box = this.checked[this.tab]?.has(n) ? "[✔]" : "[ ]";
        lines.push(`${mark} ${n + 1}. ${box} ${option}`);
      } else {
        const tick = this.single[this.tab] === n ? " ✔" : "";
        lines.push(`${mark} ${n + 1}. ${option}${tick}`);
      }
      lines.push(`     ${option.toLowerCase()}`);
    });
    const n = q.options.length;
    const mark = at === n ? "❯" : " ";
    if (q.multiSelect) {
      const box = this.checked[this.tab]?.has("other") ? "[✔]" : "[ ]";
      lines.push(
        `${mark} ${n + 1}. ${box} ${this.other[this.tab] || "Type something"}`,
      );
      const last = this.tab === this.questions.length - 1 ? "Submit" : "Next";
      lines.push(`${at === n + 1 ? "❯" : " "}    ${last}`);
    } else
      lines.push(
        `${mark} ${n + 1}. ${this.other[this.tab] || "Type something."}`,
      );
    lines.push(RULE, `  ${n + 2}. Chat about this`, "Enter to select");
  }

  answer(i: number): string[] {
    const q = this.question(i);
    if (q.multiSelect) {
      const picked = q.options.filter((_, n) => this.checked[i]?.has(n));
      return [
        ...picked,
        ...(this.checked[i]?.has("other") ? [this.other[i] ?? ""] : []),
      ];
    }
    const single = this.single[i];
    if (single === "other") return [this.other[i] ?? ""];
    return single !== null && single !== undefined
      ? [q.options[single] ?? ""]
      : [];
  }

  onOther(): boolean {
    return (
      this.tab < this.questions.length &&
      this.cursor[this.tab] === this.question(this.tab).options.length
    );
  }

  moveOn(): void {
    this.tab += 1;
    if (this.tab === this.questions.length && !this.tabs)
      this.result = [this.answer(0)];
  }

  key(key: string): void {
    this.pressed.push(key);
    const q = this.tab < this.questions.length ? this.question(this.tab) : null;
    if (key === "left" || key === "right") {
      if (this.onOther()) return; // moves the text caret
      const next = this.tab + (key === "right" ? 1 : -1);
      this.tab = Math.max(0, Math.min(this.questions.length, next));
    } else if (key === "up" || key === "down") {
      const step = key === "down" ? 1 : -1;
      if (q === null)
        this.reviewCursor = Math.max(0, Math.min(1, this.reviewCursor + step));
      else {
        const next = (this.cursor[this.tab] ?? 0) + step;
        this.cursor[this.tab] = Math.max(
          0,
          Math.min(this.rows(this.tab) - 1, next),
        );
      }
    } else if (key === "ctrl+u" && this.onOther()) this.other[this.tab] = "";
    else if (key === "enter") this.enter(q);
  }

  private enter(q: FakeQuestion | null): void {
    if (q === null) {
      if (this.reviewCursor === 0)
        this.result = this.questions.map((_, i) => this.answer(i));
      return;
    }
    const at = this.cursor[this.tab] ?? 0;
    const n = q.options.length;
    if (q.multiSelect) {
      if (at === n + 1) this.moveOn();
      else {
        const row: Ticked = at === n ? "other" : at;
        const ticked = this.checked[this.tab] as Set<Ticked>;
        if (ticked.has(row)) ticked.delete(row);
        else ticked.add(row);
      }
    } else if (at < n) {
      this.single[this.tab] = at;
      this.moveOn();
    } else if (this.other[this.tab]) {
      this.single[this.tab] = "other";
      this.moveOn();
    }
  }

  type(text: string): void {
    this.pressed.push(`type:${text}`);
    if (!this.onOther()) return;
    this.other[this.tab] += text;
    if (this.question(this.tab).multiSelect)
      this.checked[this.tab]?.add("other");
    this.key("enter");
  }

  /** `hc` as the dialog's terminal answers it. */
  hc(args: string[]): string {
    if (args[0] === "read") return this.screen();
    if (args[0] === "keys") for (const key of args.slice(2)) this.key(key);
    else if (args[0] === "send" && args[1] === "--force")
      this.type(args[3] ?? "");
    return "";
  }
}
