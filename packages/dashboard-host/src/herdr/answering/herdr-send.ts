import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { Address } from "../address";
import { HerdrError, HerdrTimeout } from "../errors";
import { ReportedQuestions } from "../question";
import { TEXT_MAX as STATUS_MAX } from "../short-text";
import type { HerdrTerminals } from "../terminals";
import type { PromptReader } from "../types";
import type { HerdrAnswers } from "./herdr-answers";
import { PythonLooseValues } from "./python-loose-values";
import { ANSWER_MAX, SEND_MAX, SEND_STATES } from "./types";

/**
 * `herdr_send`: a message to the agent in a terminal, as if typed (Python's
 * `herdr.send`). `hc send` pastes the text, line breaks and all, as one
 * bracketed paste and presses Enter once. Sent while the agent is idle, done
 * or working. While it waits on a question, the message answers it in your
 * own words, and a permission prompt with a row for own words takes it
 * there. Refused while it is blocked on anything else, or is no agent.
 *
 * The guard that holds is `hc send` itself: without --force it refuses a
 * program that is blocked when it types. When `hc send` runs out of time the
 * message may have gone, and the answer says so with `sent: null` and
 * `unsure: true`, never as a refusal.
 */
export class HerdrSend {
  /**
   * @param terminals Herdr's terminals, which hold the `hc` command.
   * @param clock The time each result carries.
   * @param answers Answers a question or permission prompt the agent waits on.
   * @param reader Reads a permission prompt's rows from the screen.
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
    private readonly answers: HerdrAnswers,
    private readonly reader: PromptReader,
  ) {}

  /** Sends the message, or gives it as the answer to the prompt the agent waits on. */
  async send(
    args: Readonly<Record<string, unknown>>,
  ): Promise<Record<string, unknown>> {
    const address = PythonText.of(args.address);
    const text =
      typeof args.text === "string" ? PythonText.strip(args.text) : "";
    if (!Address.valid(address)) throw new HerdrError("no terminal address");
    if (!text) throw new HerdrError("nothing to send");
    if (PythonText.length(text) > SEND_MAX)
      throw new HerdrError(
        `the message is over ${SEND_MAX} characters; send it in parts`,
      );
    const status = await this.answers.status(address);
    const state = PythonLooseValues.get(status, "state");
    const kind = PythonLooseValues.get(status, "kind");
    const message = PythonText.of(PythonLooseValues.get(status, "msg"));
    const asked = state === "blocked" ? ReportedQuestions.parse(message) : null;
    if (asked && (kind === undefined || kind === null || kind === "question")) {
      if (PythonText.length(text) > ANSWER_MAX)
        throw new HerdrError(
          `${address} waits on a question, and an answer in your own words holds at most ${ANSWER_MAX} characters`,
        );
      return this.unsureAnswer(address, () =>
        this.answers.answer({ address, question: asked.question, text }),
      );
    }
    if (state === "blocked" && kind === "permission") {
      if ((await this.reader.permissionDetail(address)).otherOption) {
        if (PythonText.length(text) > ANSWER_MAX)
          throw new HerdrError(
            `${address} waits on a permission prompt, and your own words to it hold at most ${ANSWER_MAX} characters`,
          );
        const prompt = PythonText.strip(PythonText.cut(message, STATUS_MAX));
        return this.unsureAnswer(address, () =>
          this.answers.answerPermission(address, status, prompt, null, text),
        );
      }
    }
    if (state === "blocked")
      throw new HerdrError(
        `${address} waits on a prompt Atlas cannot read; answer it from its card, so Enter does not pick a choice by mistake`,
      );
    if (typeof state !== "string" || !SEND_STATES.includes(state))
      throw new HerdrError(
        `${address} is ${PythonText.of(state) || "not running an agent"}; a message goes only to an agent that is idle, working or done`,
      );
    return this.typed(address, text);
  }

  /** `hc send` without --force; a timeout makes the result unsure. */
  private async typed(
    address: string,
    text: string,
  ): Promise<Record<string, unknown>> {
    try {
      await this.terminals.hc.text(["send", address, text], 15);
    } catch (error) {
      if (!(error instanceof HerdrTimeout)) throw error;
      return this.unsure(address, error, false);
    }
    return { address, sent: true, at: Times.iso(this.clock.now()) };
  }

  /**
   * A message given as a prompt's answer, with a timeout read as a send
   * reads one: the words may have gone, so the result says `sent: null` and
   * `unsure: true`, never a refusal that invites a resend.
   */
  async unsureAnswer(
    address: string,
    deliver: () => Promise<Record<string, unknown>>,
  ): Promise<Record<string, unknown>> {
    try {
      return { ...(await deliver()), sent: true, asAnswer: true };
    } catch (error) {
      if (!(error instanceof HerdrTimeout)) throw error;
      return this.unsure(address, error, true);
    }
  }

  /** The result of a send that ran out of time. */
  private unsure(
    address: string,
    error: HerdrTimeout,
    asAnswer: boolean,
  ): Record<string, unknown> {
    return {
      address,
      sent: null,
      unsure: true,
      ...(asAnswer ? { asAnswer: true } : {}),
      reason: error.message,
      at: Times.iso(this.clock.now()),
    };
  }
}
