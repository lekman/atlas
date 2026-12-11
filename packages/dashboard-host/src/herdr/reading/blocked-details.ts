import { PythonText } from "../../core/python-text";
import { HerdrError } from "../errors";
import { ReportedQuestions } from "../question";
import { TEXT_MAX } from "../short-text";
import type { HerdrTerminals } from "../terminals";
import type { PromptReader, WaitingQuestion } from "../types";
import { type JsonObject, PythonValue } from "./python-value";
import type { ThreadReader } from "./thread-reader";
import { LAST_SAID_BYTES } from "./types";

/** Why a blocked terminal waits: the prompt Herdr names, and the question or rows behind it. */
export class BlockedDetails {
  /**
   * @param terminals `hc`, for `hc get`
   * @param prompts reads the dialogs on a terminal's screen and in its transcript
   * @param threads reads the transcript behind a terminal
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly prompts: PromptReader,
    private readonly threads: ThreadReader,
  ) {}

  /**
   * Why a blocked terminal waits, from `hc get`: {kind, message, question?,
   * options?}. A question adds `questions`, every question of its call; a
   * permission prompt adds its rows as `options`, read from the screen, and
   * `otherOption`, the row that takes your own words, when it has one.
   */
  async read(address: string): Promise<JsonObject> {
    const got = await this.terminals.json(["get", address], 10);
    const holder = PythonValue.truthy(got) ? got : {};
    const status = PythonValue.getOrEmpty(holder, "status");
    const message = PythonText.cut(
      PythonValue.text(PythonValue.get(status, "msg")),
      TEXT_MAX,
    );
    const kind =
      [
        PythonValue.get(status, "kind"),
        PythonValue.get(status, "reason"),
        PythonValue.get(holder, "reason"),
      ].find((value) => PythonValue.truthy(value)) ?? null;
    const detail: JsonObject = { kind, message: message || null };
    if (detail.kind === "permission") {
      // A command may hold "answer:" itself, so a permission prompt is never read as a question.
      Object.assign(detail, await this.prompts.permissionDetail(address));
      return detail;
    }
    const asked = ReportedQuestions.parse(message);
    if (asked) {
      Object.assign(detail, asked);
      detail.kind = PythonValue.truthy(detail.kind) ? detail.kind : "question";
      detail.questions = await this.waitingQuestions(address);
      const shown = PythonValue.truthy(detail.questions)
        ? null
        : await this.prompts.screenQuestion(address);
      if (shown) {
        // The screen can be past the question Herdr names, which stays the call's first one.
        detail.question = shown.question;
        detail.options = shown.options.map((option) => option.label);
        detail.questions = [shown];
      }
    }
    return detail;
  }

  /**
   * Every question of the AskUserQuestion call a terminal waits on, from its
   * transcript, so each view can show the whole call. Null when the
   * transcript cannot be read.
   */
  async waitingQuestions(address: string): Promise<WaitingQuestion[] | null> {
    let entries: JsonObject[] | null = null;
    try {
      const read = await this.threads.read({
        address,
        detail: true,
        limit: 40,
        maxBytes: LAST_SAID_BYTES,
      });
      entries = read.entries;
    } catch (error) {
      if (!(error instanceof HerdrError)) throw error;
    }
    return entries === null ? null : this.prompts.waitingQuestions(entries);
  }
}
