import { ToolAnswers } from "../../core/tool-answers";
import type { Clock, Log, ToolHandler } from "../../core/types";
import type { HerdrTerminals } from "../terminals";
import { HerdrAnswers } from "./herdr-answers";
import { HerdrSend } from "./herdr-send";
import { HerdrPromptReader } from "./prompt-reader";
import type { DialogAnswerer } from "./types";

/**
 * The tools that answer and message agents in Herdr's terminals,
 * `herdr_answer` and `herdr_send`, as `dashboard_mcp.handle` ran them: the
 * result as JSON text, a failure logged and answered in its first 300
 * characters.
 */
export class AnsweringTools {
  /** Reads the dialogs a terminal shows; porter A's `blocked_detail` takes it too. */
  readonly reader: HerdrPromptReader;
  /** `herdr_answer`. */
  readonly answers: HerdrAnswers;
  /** `herdr_send`. */
  readonly sender: HerdrSend;

  /**
   * @param terminals Herdr's terminals, which hold the `hc` command.
   * @param clock The time each result carries, and the pause between keys.
   * @param log Where a failed call is written.
   * @param dialogs Presses the keys of a question dialog; a spec gives its own.
   */
  constructor(
    terminals: HerdrTerminals,
    clock: Clock,
    private readonly log: Log,
    dialogs?: DialogAnswerer,
  ) {
    this.reader = new HerdrPromptReader(terminals);
    this.answers = new HerdrAnswers(terminals, clock, dialogs);
    this.sender = new HerdrSend(terminals, clock, this.answers, this.reader);
  }

  /** Each tool's handler, by the tool's name. */
  handlers(): Record<string, ToolHandler> {
    return {
      herdr_answer: (args) =>
        ToolAnswers.run("herdr_answer", this.log, () =>
          this.answers.answer(args),
        ),
      herdr_send: (args) =>
        ToolAnswers.run("herdr_send", this.log, () => this.sender.send(args)),
    };
  }
}
