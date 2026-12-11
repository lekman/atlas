import { existsSync, readFileSync } from "node:fs";
import type { FinanceFiles } from "@atlas/dashboard-host";

/** UTF-8 that refuses bad bytes and keeps a byte order mark, as Python's open(encoding="utf-8"). */
const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/**
 * The finance pack's files on this machine: day.json, which names the
 * pack, and the pack's own files. Their text is never logged.
 */
export class FinanceFilesOnDisk implements FinanceFiles {
  /**
   * @param dayConfiguration day.json: COMMANDER_DAY_CONFIG, or ~/.claude/commander/day.json
   * @param home the home folder "~" stands for
   */
  constructor(
    private readonly dayConfiguration: string,
    private readonly home: string,
  ) {}

  /** day.json's text, or null when it is missing or not UTF-8. */
  async configuration(): Promise<string | null> {
    let text: string | null = null;
    try {
      text = STRICT.decode(readFileSync(this.dayConfiguration));
    } catch {
      // no day.json, or one that cannot be read: no pack is named
    }
    return text;
  }

  /** `os.path.expanduser`: "~" and "~/…" become the home folder. */
  expand(path: string): string {
    if (path === "~") return this.home;
    return path.startsWith("~/") ? this.home + path.slice(1) : path;
  }

  /** A file's text; null when nothing is there; rejects when it cannot be read as UTF-8. */
  async read(path: string): Promise<string | null> {
    if (!existsSync(path)) return null;
    return STRICT.decode(readFileSync(path));
  }
}
