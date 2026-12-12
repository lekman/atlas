import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import { type PythonDict, PythonValues } from "../python-values";
import type { FinanceFiles } from "../types";
import { FinancePack } from "./finance-pack";

const DAYS_BACK = 14;

/** One day's pack, and whether a file of that day was there but could not be read as a pack. */
interface DayRead {
  pack: PythonDict | null;
  unreadable: boolean;
}

/**
 * `admin_pack`: Admin's newest finance pack on this machine, for Radar's
 * Finance area. day.json names the pack as `adminPack`, a path with
 * "{date}" in it; Admin writes one a day, as a .json file or a Markdown
 * note with a ```json block. Read on each call, never kept.
 */
export class FinanceReader {
  /** @param files day.json and the pack's files */
  constructor(private readonly files: FinanceFiles) {}

  /**
   * {pack, fetchedFor, newerUnreadable}: the newest pack of the last two
   * weeks before `today` (YYYY-MM-DD), trimmed, or a null pack.
   * newerUnreadable says a newer day's file was there but could not be read.
   */
  async read(today: string): Promise<PythonDict> {
    const template = await this.template();
    let newerUnreadable = false;
    if (template)
      for (let back = 0; back <= DAYS_BACK; back++) {
        const day = Times.addDays(today, -back);
        const { pack, unreadable } = await this.readDay(template, day);
        if (pack !== null)
          return {
            pack: FinancePack.trim(pack),
            fetchedFor: day,
            newerUnreadable,
          };
        newerUnreadable = newerUnreadable || unreadable;
      }
    return { pack: null, fetchedFor: null, newerUnreadable };
  }

  /** The pack's path with "{date}" in it, or null when day.json names none. */
  private async template(): Promise<string | null> {
    const text = await this.files.configuration();
    let value: unknown = null;
    if (text !== null) {
      try {
        value = JSON.parse(text);
      } catch {
        // day.json is not JSON: there is no pack to read
      }
    }
    const named = PythonValues.isDict(value) ? value.adminPack : null;
    return typeof named === "string" && PythonText.strip(named) ? named : null;
  }

  /** The day's .json file, or the .md note beside it (Python's `$` allows one last newline). */
  private async readDay(template: string, day: string): Promise<DayRead> {
    const path = this.files.expand(template.replaceAll("{date}", day));
    let unreadable = false;
    for (const candidate of [path, path.replace(/\.json(?=\n?$)/, ".md")]) {
      let text: string | null = null;
      let failed = false;
      try {
        text = await this.files.read(candidate);
      } catch {
        // an unreadable file falls back to the day before, and says so
        failed = true;
      }
      if (text === null && !failed) continue;
      const pack = text === null ? null : FinancePack.parse(text);
      if (pack !== null) return { pack, unreadable: false };
      unreadable = true;
    }
    return { pack: null, unreadable };
  }
}
