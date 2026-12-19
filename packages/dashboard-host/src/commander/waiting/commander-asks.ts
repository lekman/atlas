// biome-ignore-all lint/complexity/useMathMinMax: baseline in architecture.json
import { PythonText } from "../../core/python-text";
import { CommanderRecords } from "../commander-records";
import { type PythonDict, PythonValues } from "../python-values";
import { WaitingRules } from "./waiting-rules";

/** The asks from Commander in the waiting list's shape, and the answers already given. */
export class CommanderAsks {
  /**
   * The latest day Tobias answered each task ref, from Commander's raw
   * requests, so a task answered since it was blocked is not listed again
   * while its block waits to be cleared.
   */
  static answered(rows: unknown[]): Map<string, string> {
    const answered = new Map<string, string>();
    for (const row of rows) {
      if (!PythonValues.isDict(row) || row.action !== "answer") continue;
      if (!PythonValues.text(row.ref).startsWith("db:")) continue;
      const at = PythonText.cut(
        PythonValues.text(
          PythonValues.either(row.requestedAt, row.updatedAt, ""),
        ),
        10,
      );
      const ref = row.ref as string;
      const before = answered.get(ref) ?? "";
      answered.set(ref, at > before ? at : before);
    }
    return answered;
  }

  /**
   * Cleaned requests that wait on Tobias: "asked", or "waiting" with him
   * next to act, less those that repeat a task's question.
   * @param asked the long words of each task's ask
   */
  static requests(
    requests: PythonDict[],
    asked: readonly Set<string>[],
  ): PythonDict[] {
    const items: PythonDict[] = [];
    for (const request of requests) {
      const summary = request.summary as string;
      const waiting =
        request.state === "waiting" && WaitingRules.asksMe(summary);
      if (request.state !== "asked" && !waiting) continue;
      if (WaitingRules.repeats(summary, asked)) continue;
      const item: PythonDict = {
        kind: "commander",
        id: request.id,
        worker: request.worker,
        ask: summary,
        since: PythonText.cut(PythonValues.text(request.updatedAt), 10) || null,
      };
      if (PythonValues.truthy(request.options)) item.options = request.options;
      items.push(item);
    }
    return items;
  }

  /** Commander's own pending questions (GET /questions), the text cut at 300 characters. */
  static questions(answer: unknown): PythonDict[] {
    const items: PythonDict[] = [];
    for (const question of PythonValues.items(answer)) {
      if (!PythonValues.isDict(question)) continue;
      const text = PythonText.squash(PythonValues.text(question.question));
      if (!text) continue;
      const item: PythonDict = {
        kind: "question",
        id: PythonText.cut(PythonValues.text(question.id), 80),
        worker: PythonText.cut(
          PythonValues.str(PythonValues.either(question.worker, "Commander")),
          80,
        ),
        ask: PythonText.cut(text, 300),
        since: PythonText.cut(PythonValues.text(question.askedAt), 10) || null,
      };
      const options = CommanderRecords.askOptions(question.options ?? null);
      if (options) item.options = options;
      items.push(item);
    }
    return items;
  }
}
