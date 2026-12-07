import { statSync } from "node:fs";
import { join } from "node:path";

import { CommanderDay } from "@atlas/core";

import type { DaySettings } from "./day-settings";

/** Runs a command and gives what it printed, or throws when it fails. */
export type DayExportRun = (command: readonly string[]) => Promise<string>;

/** Reads one day of the day report. */
export interface DayReader {
  /** The day, or null when it has no file. Throws when the file cannot be read. */
  read(date: string): Promise<CommanderDay | null>;
}

/** How long the export may take before the read gives up. */
const exportTimeoutMs = 10_000;

/**
 * Reads days through the commander plugin's export command, so the
 * contract's owner decides what is private. The command runs again only
 * when the day's file changes. The day's text is never logged.
 */
export class DayReaders {
  /** A reader over the settings. `run` runs the export; Bun by default. */
  static create(
    settings: DaySettings,
    run: DayExportRun = DayReaders.bun,
  ): DayReader {
    const cache = new Map<string, { stamp: number; day: CommanderDay }>();
    return {
      async read(date) {
        const stamp = DayReaders.stamp(join(settings.folder, `${date}.json`));
        if (stamp === null || !settings.exportScript) return null;
        const kept = cache.get(date);
        if (kept?.stamp === stamp) return kept.day;
        const text = await run([settings.exportScript, "--date", date]);
        const day = CommanderDay.parse(JSON.parse(text));
        cache.set(date, { stamp, day });
        return day;
      },
    };
  }

  /** When a file last changed, or null when it is not there. */
  static stamp(path: string): number | null {
    try {
      return statSync(path).mtimeMs;
    } catch {
      return null;
    }
  }

  /** Runs the export with the Bun that runs the server, and gives what it printed. */
  static async bun(command: readonly string[]): Promise<string> {
    const child = Bun.spawn([process.execPath, ...command], {
      stdout: "pipe",
      stderr: "ignore",
      timeout: exportTimeoutMs,
    });
    const [text, code] = await Promise.all([
      new Response(child.stdout).text(),
      child.exited,
    ]);
    if (code !== 0) throw new Error(`the day export stopped with code ${code}`);
    return text;
  }
}
