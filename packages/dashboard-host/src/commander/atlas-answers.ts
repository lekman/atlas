import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import type { Clock } from "../core/types";
import { CommanderRecords } from "./commander-records";
import { type PythonDict, PythonValues } from "./python-values";
import type { AtlasServer } from "./types";

/** An Atlas question's id: lower-case letters, digits and dashes (Python's `$` allows one last newline). */
const QUESTION_ID = /^[a-z0-9][a-z0-9-]{0,127}\n?$/;

/** What an answer to an Atlas question posts: the path under the question, and the body. */
export interface AtlasAnswerRequest {
  path: "answer" | "close";
  body: PythonDict;
}

/**
 * An answer to a question an agent asked through Atlas: posted to the Atlas
 * server, which hands it to the session that asked. Dismissing withdraws the
 * question. The first answer wins there.
 */
export class AtlasAnswers {
  /** The choice Beam sends to remove an ask as redundant. */
  static readonly DISMISS = "Dismiss as redundant";

  /**
   * @param atlas the Atlas server
   * @param clock the time the answer was given
   */
  constructor(
    private readonly atlas: AtlasServer,
    private readonly clock: Clock,
  ) {}

  /** `" ".join(str(value or "").split())[:80]`. */
  static cleanName(value: unknown): string {
    return CommanderRecords.clean(value, 80);
  }

  /** The request for a choice, a text, or a question of several parts. */
  static request(
    choice: string,
    text: string,
    parts: PythonDict,
  ): AtlasAnswerRequest {
    if (choice === AtlasAnswers.DISMISS)
      return {
        path: "close",
        body: { resolution: "withdrawn", ...(text ? { note: text } : {}) },
      };
    if (Object.keys(parts).length)
      return {
        path: "answer",
        body: { answers: parts, ...(text ? { note: text } : {}) },
      };
    return {
      path: "answer",
      body: {
        answer: PythonText.cut(choice || text, 1000),
        ...(choice && text ? { note: text } : {}),
      },
    };
  }

  /** Posts the answer, and answers as a request the page shows as answered. */
  async answer(
    ask: PythonDict,
    choice: string,
    text: string,
    id: string,
    ref: string,
    parts: PythonDict,
  ): Promise<PythonDict> {
    const question = PythonValues.text(PythonValues.get(ask, "id"));
    if (!QUESTION_ID.test(question))
      throw new Error("an Atlas question needs its id");
    const { path, body } = AtlasAnswers.request(choice, text, parts);
    await this.atlas.postAnswer(`/api/questions/${question}/${path}`, body);
    const now = Times.isoZ(this.clock.now());
    const who =
      AtlasAnswers.cleanName(PythonValues.get(ask, "worker")) ||
      "the session that asked";
    const answer: PythonDict = {};
    if (choice) answer.choice = choice;
    if (text) answer.text = text;
    return {
      ok: true,
      request: {
        id,
        action: "answer",
        state: "answered",
        ref,
        requestedAt: now,
        updatedAt: now,
        worker: null,
        answer,
        summary:
          choice === AtlasAnswers.DISMISS
            ? "Withdrawn."
            : `Atlas has your answer and hands it to ${who}.`,
      },
    };
  }
}
