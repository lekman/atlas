import { PythonText } from "../core/python-text";
import { type PythonDict, PythonValues } from "./python-values";
import type { Identifiers } from "./types";

const STATES = new Set([
  "received",
  "asked",
  "answered",
  "dispatched",
  "waiting",
  "done",
  "failed",
]);
const ACTIONS = ["status", "execute", "plan", "answer", "triage", "intention"];
const GRADE_VALUES = ["negative", "none", "low", "medium", "high", "veryHigh"];
const GRADE_EFFORTS = ["XS", "S", "M", "L", "XL"];

/**
 * Commander's requests as the page shows them: only the fields it draws,
 * cleaned. Python's `$` also matches before one last newline, so each
 * pattern here allows one.
 */
export class CommanderRecords {
  /** A request id the page made: dash-<8 to 64 letters, digits or dashes>. */
  static readonly REQUEST_ID = /^dash-[A-Za-z0-9-]{8,64}\n?$/;
  /** An ISO time, with Python's digits (any script). */
  static readonly ISO =
    /^\p{Nd}{4}-\p{Nd}{2}-\p{Nd}{2}T\p{Nd}{2}:\p{Nd}{2}(:\p{Nd}{2}(\.\p{Nd}+)?)?(Z|[+-]\p{Nd}{2}:\p{Nd}{2})\n?$/u;
  /** The ref every triage request carries. */
  static readonly TRIAGE_REF = "triage";

  /** `" ".join(str(v or "").split())[:n]`. */
  static clean(value: unknown, count: number): string {
    return PythonText.cut(PythonText.squash(PythonValues.text(value)), count);
  }

  /** The page's id when it is one, or a new one. */
  static requestId(raw: unknown, identifiers: Identifiers): string {
    const id = PythonValues.text(raw);
    return CommanderRecords.REQUEST_ID.test(id)
      ? id
      : `dash-${identifiers.uuid()}`;
  }

  /** One request, cleaned; null when it is no request the page made. */
  static record(raw: unknown): PythonDict | null {
    if (!PythonValues.isDict(raw)) return null;
    const get = (key: string) => PythonValues.get(raw, key);
    if (!CommanderRecords.REQUEST_ID.test(PythonValues.text(get("id"))))
      return null;
    const state = PythonValues.truthy(get("state"))
      ? PythonValues.str(get("state"))
      : "received";
    const action = ACTIONS.includes(get("action") as string)
      ? (get("action") as string)
      : "status";
    const out: PythonDict = {
      id: PythonValues.str(get("id")),
      action,
      state: STATES.has(state) ? state : "received",
      summary: CommanderRecords.clean(get("summary"), 300),
      worker: PythonValues.truthy(get("worker"))
        ? PythonText.cut(PythonValues.str(get("worker")), 80)
        : null,
      updatedAt:
        PythonText.cut(PythonValues.text(get("updatedAt")), 40) || null,
      options: CommanderRecords.askOptions(get("options")),
    };
    if (action === "triage") {
      out.ref = CommanderRecords.TRIAGE_REF;
      out.suggestions = CommanderRecords.triageSuggestions(get("suggestions"));
    }
    return out;
  }

  /** Up to four answer options, AskUserQuestion style: {label, description?, recommended?}; null for none. */
  static askOptions(raw: unknown): PythonDict[] | null {
    if (!Array.isArray(raw)) return null;
    const out: PythonDict[] = [];
    for (const option of raw.slice(0, 4)) {
      if (!PythonValues.isDict(option)) continue;
      const label = PythonValues.get(option, "label");
      if (!PythonText.strip(PythonValues.text(label))) continue;
      const item: PythonDict = {
        label: PythonText.cut(PythonText.squash(PythonValues.str(label)), 80),
      };
      const description = PythonValues.get(option, "description");
      if (PythonValues.truthy(description))
        item.description = CommanderRecords.clean(description, 300);
      if (PythonValues.get(option, "recommended") === true)
        item.recommended = true;
      out.push(item);
    }
    return out.length ? out : null;
  }

  /** Commander's suggested grades for a triage request: {ref, value, effort, why?}; null for none. */
  static triageSuggestions(raw: unknown): PythonDict[] | null {
    if (!Array.isArray(raw)) return null;
    const out: PythonDict[] = [];
    for (const option of raw.slice(0, 80)) {
      if (!PythonValues.isDict(option)) continue;
      const ref = PythonValues.text(PythonValues.get(option, "ref"));
      const value = PythonValues.get(option, "value");
      const effort = PythonValues.get(option, "effort");
      if (!ref.startsWith("db:")) continue;
      if (!GRADE_VALUES.includes(value as string)) continue;
      if (!GRADE_EFFORTS.includes(effort as string)) continue;
      const item: PythonDict = { ref: PythonText.cut(ref, 140), value, effort };
      const why = PythonValues.get(option, "why");
      if (PythonValues.truthy(why)) item.why = CommanderRecords.clean(why, 240);
      out.push(item);
    }
    return out.length ? out : null;
  }

  /**
   * What a send answers: the request as sent, then Commander's record over
   * it without its empty fields, then the fields the page must keep.
   */
  static outcome(base: PythonDict, raw: unknown, keep: PythonDict): PythonDict {
    const out: PythonDict = { ...base };
    for (const [key, value] of Object.entries(
      CommanderRecords.record(raw) ?? {},
    ))
      if (value !== null && value !== "") out[key] = value;
    return Object.assign(out, keep);
  }

  /** The rows of Commander's list answer: a list, or {requests} or {items}. */
  static rows(answer: unknown): unknown[] {
    if (Array.isArray(answer)) return answer;
    if (!PythonValues.truthy(answer)) return [];
    const requests = PythonValues.get(answer, "requests");
    if (PythonValues.truthy(requests)) return PythonValues.iterate(requests);
    return PythonValues.items(PythonValues.get(answer, "items"));
  }
}
