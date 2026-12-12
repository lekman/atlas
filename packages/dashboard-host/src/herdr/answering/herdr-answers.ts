import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { Address } from "../address";
import { HerdrError } from "../errors";
import { ReportedQuestions } from "../question";
import { TEXT_MAX as STATUS_MAX } from "../short-text";
import type { HerdrTerminals } from "../terminals";
import { AnswerArguments } from "./answer-arguments";
import { DialogAnswering } from "./dialog-answering";
import { PermissionKeys } from "./permission-keys";
import { PythonLooseValues } from "./python-loose-values";
import { ANSWER_MAX, type DialogAnswerer } from "./types";

/**
 * `herdr_answer`: answers the question or permission prompt a terminal waits
 * on, once `hc get` shows the same prompt still waiting (Python's
 * `herdr.answer` and `herdr.answer_permission`).
 */
export class HerdrAnswers {
  private readonly permissions: PermissionKeys;

  /**
   * @param terminals Herdr's terminals, which hold the `hc` command.
   * @param clock The time each answer carries, and the pause between keys.
   * @param dialogs Presses the keys of a question dialog; a spec gives its own.
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
    private readonly dialogs: DialogAnswerer = new DialogAnswering(
      terminals,
      clock,
    ),
  ) {
    this.permissions = new PermissionKeys(terminals, clock);
  }

  /**
   * Answers the permission prompt a terminal waits on, once its message
   * still reads as the prompt the reader saw: a row by its label, or your
   * own words on the row that takes them. Approve picks the plain "Yes";
   * Reject presses Escape, Claude's own "No".
   */
  async answerPermission(
    address: string,
    status: unknown,
    prompt: string,
    choice: string | null,
    text: string | null = null,
  ): Promise<Record<string, unknown>> {
    const message = PythonText.of(PythonLooseValues.get(status, "msg"));
    if (PythonText.strip(PythonText.cut(message, STATUS_MAX)) !== prompt)
      throw new HerdrError(
        `the permission prompt in ${address} changed; read it again`,
      );
    const words =
      typeof text === "string" && PythonText.strip(text)
        ? PythonText.cut(PythonText.strip(text), ANSWER_MAX)
        : null;
    const decision = PythonText.strip(choice ?? "");
    if (!words && !decision)
      throw new HerdrError("give a choice or an answer in your own words");
    let picked: string;
    if (!words && decision.toLowerCase() === "reject") {
      await this.terminals.hc.text(["keys", address, "esc"], 10);
      picked = "Reject";
    } else {
      const approve = decision.toLowerCase() === "approve";
      const label = approve ? "Yes" : decision;
      picked = await this.permissions.answer(
        address,
        words ? null : label,
        words,
      );
      if (approve && !words) picked = "Approve";
    }
    return {
      address,
      question: prompt,
      answered: true,
      choice: picked,
      ...(words ? { text: words } : {}),
      at: Times.iso(this.clock.now()),
    };
  }

  /**
   * Answers the question a terminal waits on: each question's picks and own
   * words, then the review. Nothing is pressed unless the same question is
   * still waiting. A permission prompt takes a row by label, or own words.
   */
  async answer(
    args: Readonly<Record<string, unknown>>,
  ): Promise<Record<string, unknown>> {
    const address = PythonText.of(args.address);
    const question = PythonText.strip(PythonText.of(args.question));
    if (!Address.valid(address)) throw new HerdrError("no terminal address");
    if (!question) throw new HerdrError("say which question you answer");
    const status = await this.status(address);
    if (PythonLooseValues.get(status, "state") !== "blocked")
      throw new HerdrError(`${address} no longer waits on a question`);
    if (PythonLooseValues.get(status, "kind") === "permission") {
      const choice = typeof args.choice === "string" ? args.choice : null;
      const text = typeof args.text === "string" ? args.text : null;
      return this.answerPermission(address, status, question, choice, text);
    }
    const answers = AnswerArguments.of(args, question);
    const asked = ReportedQuestions.parse(
      PythonText.of(PythonLooseValues.get(status, "msg")),
    );
    // The card names each question it answers, and the driver presses nothing unless the screen shows it.
    // Herdr's own words name the call's first question only, so they check an answer that names none.
    const named = Array.isArray(args.answers) && args.answers.length > 0;
    if (!asked || (!named && asked.question !== question))
      throw new HerdrError(`the question in ${address} changed; read it again`);
    await this.dialogs.answer(address, answers, named);
    const only = answers.length === 1 ? answers[0] : undefined;
    return {
      address,
      question,
      answered: true,
      answers,
      ...(only && only.picks.length === 1 && !only.other
        ? { choice: only.picks[0] }
        : {}),
      ...(only?.other ? { text: only.other } : {}),
      at: Times.iso(this.clock.now()),
    };
  }

  /** `(hc_json("get", address) or {}).get("status") or {}`. */
  async status(address: string): Promise<unknown> {
    const got = await this.terminals.json(["get", address], 10);
    const found = PythonLooseValues.get(
      PythonLooseValues.truthy(got) ? got : {},
      "status",
    );
    return PythonLooseValues.truthy(found) ? found : {};
  }
}
