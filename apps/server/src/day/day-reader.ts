// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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
/** How many days the reader keeps, so asking for many dates cannot grow it without end. */
const keptDays = 14;

/**
 * Reads days through the commander plugin's export command, so the
 * contract's owner decides what is private. The command runs again only
 * when the day's file changes. Reads of the same day and file share one
 * run, and runs go one at a time, so many requests never start many
 * children. A run that fails is forgotten, so a later read tries again.
 * The day's text is never logged.
 */
export class DayReaders {
  /** A reader over the settings. `run` runs the export; Bun by default. */
  static create(
    settings: DaySettings,
    run: DayExportRun = DayReaders.bun,
  ): DayReader {
    const cache = new Map<string, { stamp: number; day: CommanderDay }>();
    const running = new Map<string, Promise<CommanderDay>>();
    let queue: Promise<unknown> = Promise.resolve();
    const exported = (date: string, stamp: number) => {
      const key = `${date}@${stamp}`;
      const known = running.get(key);
      if (known) return known;
      const next = queue.then(async () => {
        const text = await run([settings.exportScript!, "--date", date]);
        return CommanderDay.parse(JSON.parse(text));
      });
      // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: the queue only waits for the run to settle; the caller gets the rejection from the run itself
      queue = next.catch(() => undefined);
      running.set(key, next);
      // The first reaction to settle forgets the run, so a retry after a
      // failure starts a new one at once.
      next.then(
        (day) => {
          running.delete(key);
          cache.delete(date);
          cache.set(date, { stamp, day });
          if (cache.size > keptDays)
            cache.delete(cache.keys().next().value as string);
        },
        () => running.delete(key),
      );
      return next;
    };
    return {
      async read(date) {
        const stamp = DayReaders.stamp(join(settings.folder, `${date}.json`));
        if (stamp === null || !settings.exportScript) return null;
        const kept = cache.get(date);
        if (kept?.stamp === stamp) return kept.day;
        return exported(date, stamp);
      },
    };
  }

  /** When a file last changed, or null when it is not there. Any other failure throws. */
  static stamp(path: string): number | null {
    try {
      return statSync(path).mtimeMs;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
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
