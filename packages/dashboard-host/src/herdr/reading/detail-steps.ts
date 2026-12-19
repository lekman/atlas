// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { PythonText } from "../../core/python-text";
import { ShortText } from "../short-text";
import { DrawnInputs } from "./drawn-inputs";
import { PythonValue } from "./python-value";
import { DetailBlocks } from "./detail-blocks";
import { TranscriptSteps } from "./transcript-steps";
import {
  DETAIL_INPUT_MAX,
  DETAIL_TEXT_MAX,
  DRAWN_TOOLS,
  type DrawnCall,
  type TranscriptStep,
  WHOLE_INPUT_MAX,
  WHOLE_INPUT_PAGE,
} from "./types";

/**
 * The conversation for the console's chat: each step with an `id` that stays
 * the same from read to read, a tool call with its `input`, its result as a
 * `result` step that names the call by `toolUseId`, and thinking as a
 * `thinking` step. Bookkeeping records and side chains are left out, as in
 * `TranscriptSteps.entries`. The calls the chat draws from their input get it
 * whole, within the page's share.
 */
export class DetailSteps {
  /** The chat's steps in transcript lines (Python's `detail_entries`). */
  static entries(lines: readonly string[]): TranscriptStep[] {
    const out: TranscriptStep[] = [];
    const drawn: DrawnCall[] = [];
    for (const line of lines) {
      const record = TranscriptSteps.record(line);
      if (!record || PythonValue.truthy(record.isSidechain)) continue;
      const kind = record.type;
      const at = record.timestamp ?? null;
      const id = PythonValue.text(record.uuid);
      if (kind === "system" && record.subtype === "away_summary") {
        const text = ShortText.short(record.content, DETAIL_TEXT_MAX);
        out.push({ id, role: "summary", at, text });
        continue;
      }
      if (kind === "system" && record.subtype === "local_command") {
        // A command Claude Code runs itself (/context, /model): newer versions write what it printed, and
        // sometimes the command, as a system record with the same tags an older version put in a user
        // record. It is given as a user step, so the chat reads the tags as it reads a user step's.
        const content = record.content;
        if (typeof content === "string" && PythonText.strip(content)) {
          const text = ShortText.ends(
            PythonText.strip(content),
            DETAIL_TEXT_MAX,
          );
          out.push({ id, role: "user", at, text });
        }
        continue;
      }
      if (kind !== "user" && kind !== "assistant") continue;
      if (PythonValue.truthy(record.isMeta)) continue;
      const message = PythonValue.isDict(record.message) ? record.message : {};
      const content = message.content;
      if (typeof content === "string") {
        if (kind === "user" && PythonText.strip(content)) {
          const text = ShortText.short(
            PythonText.strip(content),
            DETAIL_TEXT_MAX,
          );
          out.push({ id, role: "user", at, text });
        }
        continue;
      }
      const blocks = Array.isArray(content) ? content : [];
      const reply = DetailBlocks.reply(kind, message);
      blocks.forEach((block, n) => {
        if (!PythonValue.isDict(block)) return;
        const step = { id: `${id}:${n}`, at, ...reply };
        const made = DetailBlocks.step(step, kind, block);
        if (!made) return;
        out.push(made);
        const name = String(made.tool ?? "");
        if (made.role === "tool" && DRAWN_TOOLS.includes(name))
          drawn.push({ step: made, name, data: DetailBlocks.input(block) });
      });
    }
    DetailSteps.fitDrawnInputs(drawn);
    return out;
  }

  /**
   * Gives each drawn call its input whole up to `WHOLE_INPUT_MAX` characters,
   * the newest first, until the page has spent `WHOLE_INPUT_PAGE`; older ones
   * get `DETAIL_INPUT_MAX`. Each text cut short is named in the step's
   * `inputCut`. An input that cannot be cut that way keeps its start and end.
   */
  static fitDrawnInputs(drawn: readonly DrawnCall[]): void {
    let spent = 0;
    for (const { step, name, data } of [...drawn].reverse()) {
      const limit = Math.min(
        WHOLE_INPUT_MAX,
        Math.max(DETAIL_INPUT_MAX, WHOLE_INPUT_PAGE - spent),
      );
      const fitted = DrawnInputs.fit(name, data, limit);
      if (fitted) {
        step.input = fitted[0];
        if (fitted[1].length) step.inputCut = fitted[1];
      }
      spent += PythonText.length(String(step.input));
    }
  }
}
