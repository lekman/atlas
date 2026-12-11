import { PythonJson } from "../../../core/python-json";
import { FakeDialog } from "./fake-dialog";
import { RULE } from "./older-screens";

/**
 * The dialog as 2.1.340 draws it (test_herdr_ask_newer.py's NewerDialog):
 * the keys work as in the older dialog, except that own words typed into a
 * multi-select question stay ticked and move on to Next, and that one
 * question alone is sent without a review.
 */
export class NewerDialog extends FakeDialog {
  override get tabs(): boolean {
    return this.questions.length > 1;
  }

  override screen(): string {
    if (this.result !== null) return "⏺ Answered Claude's questions:\n❯ \n";
    const marks = this.questions.map(
      (q, i) => q.header + (this.answer(i).length ? " ✔" : ""),
    );
    const head = this.tabs
      ? `  Ask  ${marks.join("   ")}   Submit`
      : `  Ask · ${this.question(0).header}`;
    const lines = [RULE, head, ""];
    const foot = ["", "  ↑/↓ to navigate · Esc to cancel", RULE];
    if (this.tab === this.questions.length) {
      this.questions.forEach((q, i) => {
        const ownWords =
          this.checked[i]?.has("other") || this.single[i] === "other";
        const own = ownWords ? this.other[i] : null;
        const words = this.answer(i).map((w) =>
          w === own ? PythonJson.dumps(w) : w,
        );
        lines.push(`  ${q.header}:    ${words.join(", ") || "Not answered"}`);
      });
      lines.push(
        "",
        `  ${this.reviewCursor === 0 ? "❯" : " "} 1. Submit answers`,
        `  ${this.reviewCursor === 1 ? "❯" : " "} 2. Cancel`,
      );
      return `${[...lines, ...foot].join("\n")}\n`;
    }
    const q = this.question(this.tab);
    lines.push(`  ${q.question}`);
    const at = this.cursor[this.tab];
    const n = q.options.length;
    [...q.options, this.other[this.tab] || "Type something else"].forEach(
      (label, i) => {
        const ticked = this.checked[this.tab]?.has(i < n ? i : "other");
        const box = q.multiSelect ? (ticked ? "[✔] " : "[ ] ") : "";
        const tick = this.single[this.tab] === i ? " ✔" : "";
        lines.push(`  ${at === i ? "❯" : " "} ${i + 1}. ${box}${label}${tick}`);
        if (i < n) lines.push(`         about ${label}`);
      },
    );
    if (q.multiSelect)
      lines.push(
        `  ${at === n + 1 ? "❯" : " "}    ${this.tabs ? "Next" : "Submit"}`,
      );
    return `${[...lines, ...foot].join("\n")}\n`;
  }

  override type(text: string): void {
    if (this.onOther() && this.question(this.tab).multiSelect) {
      this.pressed.push(`type:${text}`);
      this.other[this.tab] += text;
      this.checked[this.tab]?.add("other");
      this.cursor[this.tab] = (this.cursor[this.tab] ?? 0) + 1;
      return;
    }
    super.type(text);
  }
}
