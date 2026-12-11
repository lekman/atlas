import { Address } from "../address";
import { type JsonObject, PythonValue } from "./python-value";
import type { TranscriptStep } from "./types";
import { PythonText } from "../../core/python-text";

/** What Python's `x or None` gives: the value when it is true, else null. */
const orNull = (value: unknown): unknown =>
  PythonValue.truthy(value) ? value : null;

/** Herdr's terminals in the shape the console reads. */
export class TerminalRecords {
  /** One terminal from `hc ls`, in the shape the console reads. */
  static from(raw: JsonObject, local: string): JsonObject {
    const address = PythonValue.text(raw.address);
    const [machine, terminal] = Address.split(address, local);
    const where = PythonValue.text(raw.where);
    const split = where.lastIndexOf(" / ");
    let space = split < 0 ? "" : where.slice(0, split);
    let tab = split < 0 ? where : where.slice(split + 3);
    if (!space) {
      space = where;
      tab = "";
    }
    const cwd = PythonValue.text(raw.cwd);
    const trimmed = PythonText.stripOf(cwd, "/", "end");
    const status = raw.status;
    return {
      address:
        address.includes("/") || !local ? address : `${local}/${terminal}`,
      machine,
      terminal,
      agent: orNull(raw.agent),
      folder: trimmed.slice(trimmed.lastIndexOf("/") + 1) || null,
      cwd: cwd || null,
      state: orNull(raw.state),
      status: typeof status === "string" ? status : null,
      where: where || null,
      space: space || null,
      session: space || null,
      tab: tab || null,
      turn: PythonValue.isInt(raw.turn) ? raw.turn : null,
    };
  }

  /** What the agent said last, when nothing was typed to it after: {at, text}, or null. */
  static lastSaid(read: {
    entries?: readonly TranscriptStep[];
  }): { at: unknown; text: unknown } | null {
    for (const entry of [...(read.entries ?? [])].reverse()) {
      if (entry.role === "user") return null;
      if (entry.role === "assistant" && PythonValue.truthy(entry.text))
        return { at: entry.at ?? null, text: entry.text };
    }
    return null;
  }
}
