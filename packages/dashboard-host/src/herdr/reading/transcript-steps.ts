import { PythonText } from "../../core/python-text";
import { ShortText } from "../short-text";
import { type JsonObject, PythonValue } from "./python-value";
import type { TranscriptStep } from "./types";

/** The input fields that say what a tool call does, in the order they are looked for. */
const SUMMARY_KEYS = [
  "description",
  "command",
  "file_path",
  "pattern",
  "url",
  "prompt",
  "query",
  "skill",
];

/** The steps of a Claude transcript as the console's list of agents reads them. */
export class TranscriptSteps {
  /** One transcript line as a JSON object, or null when it is not one (Python's `json.loads` and `isinstance(rec, dict)`). */
  static record(line: string): JsonObject | null {
    let found: unknown = null;
    try {
      found = JSON.parse(line) as unknown;
    } catch {
      // Not JSON: the line is left out.
    }
    return PythonValue.isDict(found) ? found : null;
  }

  /** A tool call in one line: its name and the input field that says what it does. */
  static toolSummary(block: JsonObject): string {
    const data = PythonValue.isDict(block.input) ? block.input : {};
    for (const key of SUMMARY_KEYS) {
      const value = Object.hasOwn(data, key) ? data[key] : undefined;
      if (typeof value === "string" && PythonText.strip(value))
        return ShortText.short(
          PythonText.splitLines(PythonText.strip(value))[0],
          200,
        );
    }
    const questions = data.questions;
    if (
      Array.isArray(questions) &&
      questions.length > 0 &&
      PythonValue.isDict(questions[0])
    )
      return ShortText.short(PythonValue.text(questions[0].question), 200);
    return "";
  }

  /** A tool result's text: a string as it is, or the text blocks of a list joined, an image as [image]. */
  static resultText(content: unknown): string {
    if (typeof content === "string") return content;
    const parts: string[] = [];
    for (const block of Array.isArray(content) ? content : []) {
      if (PythonValue.isDict(block) && block.type === "text")
        parts.push(PythonValue.text(block.text));
      else if (PythonValue.isDict(block) && block.type === "image")
        parts.push("[image]");
    }
    return parts.join("\n");
  }

  /**
   * The conversation in transcript lines: what was typed, what Claude wrote,
   * the tools it called and the away summaries. Tool results, thinking and
   * bookkeeping records are left out.
   */
  static entries(lines: readonly string[]): TranscriptStep[] {
    const out: TranscriptStep[] = [];
    for (const line of lines) {
      const record = TranscriptSteps.record(line);
      if (!record || PythonValue.truthy(record.isSidechain)) continue;
      const kind = record.type;
      const at = record.timestamp ?? null;
      if (kind === "system" && record.subtype === "away_summary") {
        out.push({
          role: "summary",
          at,
          text: ShortText.short(record.content),
        });
        continue;
      }
      if (kind !== "user" && kind !== "assistant") continue;
      const message = PythonValue.isDict(record.message) ? record.message : {};
      const content = message.content;
      const meta = PythonValue.truthy(record.isMeta);
      if (typeof content === "string") {
        if (kind === "user" && PythonText.strip(content) && !meta)
          out.push({
            role: "user",
            at,
            text: ShortText.short(PythonText.strip(content)),
          });
        continue;
      }
      if (!Array.isArray(content)) continue;
      for (const block of content)
        TranscriptSteps.block(out, block, kind, at, meta);
    }
    return out;
  }

  /** The step one block of a user or assistant record adds, if any. */
  private static block(
    out: TranscriptStep[],
    block: unknown,
    kind: string,
    at: unknown,
    meta: boolean,
  ): void {
    if (!PythonValue.isDict(block)) return;
    if (
      block.type === "text" &&
      PythonText.strip(PythonValue.text(block.text)) &&
      !meta
    ) {
      const text = PythonText.strip(PythonValue.str(block.text));
      out.push({
        role: kind,
        at,
        text:
          kind === "assistant" ? ShortText.ends(text) : ShortText.short(text),
      });
    } else if (kind === "assistant" && block.type === "tool_use") {
      out.push({
        role: "tool",
        at,
        tool: PythonValue.text(block.name),
        text: TranscriptSteps.toolSummary(block),
      });
    }
  }
}
