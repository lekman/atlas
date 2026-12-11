import { PythonText } from "../core/python-text";
import { CommanderRecords } from "./commander-records";
import { type PythonDict, PythonValues } from "./python-values";

const BANDS = ["today", "tomorrow", "future", "unscheduled"];

/**
 * The item a relay sends to Commander as the page queued it, since a relay
 * has no Dashboard.md to look it up in.
 */
export class RelayItems {
  /** The queued item, checked: a known client, a title, an https link if any. */
  static of(raw: unknown, names: Record<string, string>): PythonDict {
    if (!PythonValues.isDict(raw))
      throw new Error("the queued request has no item");
    const get = (key: string) => PythonValues.get(raw, key);
    const customer = PythonValues.text(get("customer"));
    if (!Object.hasOwn(names, customer)) throw new Error("unknown client");
    const link = PythonValues.text(get("link"));
    const title = CommanderRecords.clean(get("title"), 300);
    if (!title || (link && !link.startsWith("https://")))
      throw new Error(
        "the queued item needs a title, and its link must be https",
      );
    const band = BANDS.includes(get("band") as string) ? get("band") : null;
    return {
      customer,
      title,
      key: PythonText.cut(PythonValues.text(get("key")), 60) || null,
      link: link || null,
      band,
      day: PythonText.cut(PythonValues.text(get("day")), 40) || null,
      done: false,
    };
  }
}
