import { PythonText } from "../../core/python-text";
import { AtlasAnswers } from "../atlas-answers";
import { CommanderRecords } from "../commander-records";
import { type PythonDict, PythonValues } from "../python-values";

const RECOMMENDED = /\s*\(recommended\)\s*/gi;

/** Questions agents asked through Atlas that are still open, in the waiting list's shape. */
export class AtlasQuestions {
  /**
   * Each open question that is not card-only, with its first part's
   * choices, and each part with its own when it has several.
   * @param rows Atlas's answer to GET /api/questions?state=open
   * @param clients tasks.json's clients: database client id to the page's customer key
   */
  static items(rows: unknown, clients: Record<string, unknown>): PythonDict[] {
    const items: PythonDict[] = [];
    for (const question of Array.isArray(rows) ? rows : []) {
      if (!PythonValues.isDict(question)) continue;
      const get = (key: string) => PythonValues.get(question, key);
      if (
        PythonValues.truthy(get("cardOnly")) ||
        !PythonValues.truthy(get("questions"))
      )
        continue;
      const parts = AtlasQuestions.list(get("questions"));
      const first = PythonValues.isDict(parts[0]) ? parts[0] : {};
      const text = PythonText.squash(
        PythonValues.text(
          PythonValues.either(
            PythonValues.get(first, "question"),
            get("title"),
          ),
        ),
      );
      if (!text) continue;
      const several = parts.length > 1;
      const clientId = get("clientId");
      const item: PythonDict = {
        kind: "atlas",
        id: PythonText.cut(PythonValues.str(get("id")), 80),
        ask: several
          ? CommanderRecords.clean(PythonValues.either(get("title"), text), 300)
          : PythonText.cut(text, 300),
        worker:
          AtlasQuestions.cleanName(
            PythonValues.get(
              PythonValues.either(get("session"), {}),
              "address",
            ),
          ) || "an agent",
        customer:
          typeof clientId === "string" && Object.hasOwn(clients, clientId)
            ? clients[clientId]
            : "other",
        since: PythonText.cut(PythonValues.text(get("askedAt")), 40) || null,
      };
      const options = AtlasQuestions.options(first);
      if (options.length) item.options = options;
      if (several) item.parts = AtlasQuestions.parts(parts);
      if (PythonValues.truthy(get("taskId")))
        item.ref = `db:${PythonText.cut(PythonValues.str(get("taskId")), 120)}`;
      items.push(item);
    }
    return items;
  }

  /** Up to eight choices of one question: the label without "(Recommended)", which becomes a flag. */
  static options(part: PythonDict): PythonDict[] {
    const options: PythonDict[] = [];
    for (const option of PythonValues.items(
      PythonValues.get(part, "options"),
    )) {
      if (!PythonValues.isDict(option) || !PythonValues.truthy(option.label))
        continue;
      const label = CommanderRecords.clean(option.label, 200);
      const recommended = label.toLowerCase().includes("(recommended)");
      const item: PythonDict = {
        label: PythonText.strip(label.replace(RECOMMENDED, " ")) || label,
      };
      if (PythonValues.truthy(option.description))
        item.description = CommanderRecords.clean(option.description, 500);
      if (recommended) item.recommended = true;
      options.push(item);
    }
    return options.slice(0, 8);
  }

  /** The first four parts that have a question, each with its own choices. */
  static parts(parts: unknown[]): PythonDict[] {
    return parts
      .slice(0, 4)
      .filter(
        (part): part is PythonDict =>
          PythonValues.isDict(part) && PythonValues.truthy(part.question),
      )
      .map((part) => ({
        question: PythonText.cut(PythonValues.str(part.question), 1000),
        ...(PythonValues.truthy(part.header)
          ? {
              header: PythonText.cut(AtlasQuestions.cleanName(part.header), 60),
            }
          : {}),
        options: AtlasQuestions.options(part),
      }));
  }

  private static cleanName(value: unknown): string {
    return AtlasAnswers.cleanName(value);
  }

  /** `q["questions"]` as Python indexes it: a list or a string; a dict has no item 0. */
  private static list(value: unknown): unknown[] {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") return Array.from(value);
    throw new Error("0");
  }
}
