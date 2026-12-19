// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import { AnsweredTask } from "./answered-task";
import type { AtlasAnswers } from "./atlas-answers";
import { CommanderRecords } from "./commander-records";
import { type PythonDict, PythonValues } from "./python-values";
import type { CommanderToolPorts } from "./types";

const ASK_KINDS = ["task", "commander", "question", "atlas"];
const ANSWER_REF =
  /^(db:[a-z0-9][a-z0-9-]{0,127}|ask:(task|commander|question|atlas):[A-Za-z0-9:._-]{1,128})\n?$/;
const SENT_FIELDS: [string, number][] = [
  ["id", 80],
  ["ref", 140],
  ["worker", 80],
  ["customer", 40],
  ["title", 300],
];

/** The ports answering an ask needs. */
export type CommanderAnswerPorts = Pick<
  CommanderToolPorts,
  "commander" | "identifiers" | "tasks" | "clock"
>;

/**
 * `commander_answer`: Tobias's answer to a Waiting on you ask, from the
 * sidebar: a chosen option, free text, or both. Sent to Commander as an
 * "answer" request, or to the Atlas server for a question asked there.
 */
export class CommanderAnswers {
  /**
   * @param ports Commander, the task database, the time and new ids
   * @param atlas posts answers to questions asked through Atlas
   */
  constructor(
    private readonly ports: CommanderAnswerPorts,
    private readonly atlas: AtlasAnswers,
  ) {}

  /** The answer, sent; a blocked task it answers is unblocked, with a warning when that fails. */
  async answer(args: PythonDict): Promise<PythonDict> {
    const ask = args.ask ?? null;
    const answer = args.answer ?? null;
    if (
      !PythonValues.isDict(ask) ||
      !ASK_KINDS.includes(PythonValues.get(ask, "kind") as string)
    )
      throw new Error("ask.kind must be task, commander or question");
    if (!PythonValues.isDict(answer))
      throw new Error("answer must be an object with choice, text or both");
    const kind = ask.kind as string;
    const choice = CommanderRecords.clean(
      PythonValues.get(answer, "choice"),
      200,
    );
    const text = PythonText.cut(
      PythonText.strip(PythonValues.text(PythonValues.get(answer, "text"))),
      2000,
    );
    const parts = CommanderAnswers.parts(
      PythonValues.get(answer, "answers"),
      kind,
    );
    if (!choice && !text && !Object.keys(parts).length)
      throw new Error("answer needs a choice, text or answers");
    const ref = PythonValues.text(args.ref);
    if (!ANSWER_REF.test(ref))
      throw new Error("ref must be db:<task id> or ask:<kind>:<id>");
    const id = CommanderRecords.requestId(args.id, this.ports.identifiers);
    if (kind === "atlas")
      return this.atlas.answer(ask, choice, text, id, ref, parts);
    const sentAsk: PythonDict = {
      kind,
      ask: CommanderRecords.clean(PythonValues.get(ask, "ask"), 300),
    };
    for (const [key, count] of SENT_FIELDS)
      if (PythonValues.truthy(PythonValues.get(ask, key)))
        sentAsk[key] = CommanderRecords.clean(ask[key], count);
    const now = Times.isoZ(this.ports.clock.now());
    const sentAnswer: PythonDict = {};
    if (choice) sentAnswer.choice = choice;
    if (text) sentAnswer.text = text;
    if (PythonValues.get(answer, "always") === true) sentAnswer.always = true;
    const body = {
      id,
      action: "answer",
      ref,
      ask: sentAsk,
      answer: sentAnswer,
      requestedAt: now,
    };
    const reply = await this.ports.commander.request("POST", "/requests", body);
    const base = {
      id,
      action: "answer",
      state: "received",
      summary: "",
      worker: null,
      updatedAt: now,
    };
    const result: PythonDict = {
      ok: true,
      request: CommanderRecords.outcome(base, reply, { ref, requestedAt: now }),
    };
    if (kind === "task" && ref.startsWith("db:")) {
      const warning = await AnsweredTask.clear(
        this.ports.tasks,
        PythonText.slice(ref, 3),
        id,
        choice || text,
      );
      if (warning) result.warning = warning;
    }
    return result;
  }

  /** An Atlas question's parts, each answer by its question text; {} for any other kind. */
  static parts(raw: unknown, kind: string): PythonDict {
    const parts: PythonDict = {};
    if (!PythonValues.isDict(raw) || kind !== "atlas") return parts;
    for (const [key, value] of Object.entries(raw)) {
      const said = PythonText.strip(PythonValues.str(value));
      if (said) parts[PythonText.cut(key, 1000)] = PythonText.cut(said, 1000);
    }
    return parts;
  }
}
