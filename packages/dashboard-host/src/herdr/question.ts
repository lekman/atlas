// biome-ignore-all lint/complexity/useOptionalChain: baseline in architecture.json
import { PythonText } from "../core/python-text";

/** The question Herdr reports a terminal waits on, and the choices it names. */
export interface ReportedQuestion {
  question: string;
  options: string[];
}

/** The question in Herdr's status message for a terminal that waits on one. */
export class ReportedQuestions {
  /**
   * The question Claude reports while it waits, as `answer: Which colour?
   * (Red · Blue)`, possibly after a failed hook's error text. Null when the
   * message holds no question.
   */
  static parse(message: unknown): ReportedQuestion | null {
    if (typeof message !== "string" || !message.includes("answer:"))
      return null;
    let text = PythonText.strip(
      message.slice(message.lastIndexOf("answer:") + 7),
    );
    let options: string[] = [];
    const found = ReportedQuestions.optionList(text);
    if (found && found[1].includes("·")) {
      options = found[1]
        .split("·")
        .map((o) => PythonText.strip(o))
        .filter((o) => o !== "");
      text = PythonText.stripEnd(text.slice(0, found[0]));
    }
    return text ? { question: text, options } : null;
  }

  /**
   * The "(A · B)" that ends `text`, with parentheses inside a choice kept,
   * as in "(North (Recommended) · South)": where it starts, and what it
   * holds. Null when `text` does not end in one.
   */
  static optionList(text: string): [number, string] | null {
    if (!text.endsWith(")")) return null;
    let depth = 0;
    for (let i = text.length - 1; i >= 0; i--) {
      if (text[i] === ")") depth++;
      else if (text[i] === "(") {
        depth--;
        if (depth === 0) return [i, text.slice(i + 1, -1)];
      }
    }
    return null;
  }
}
