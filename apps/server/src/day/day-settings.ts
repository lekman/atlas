import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Where the day report's days come from. */
export interface DaySettings {
  /** The folder of day files, to tell a missing day from a broken one: `ATLAS_DAY_FOLDER`. */
  folder: string;
  /**
   * The commander plugin's `export.ts`, which prints a day without its
   * private parts: `ATLAS_DAY_EXPORT`. By default the newest one installed.
   * Null when none is installed, and then no day is read.
   */
  exportScript: string | null;
}

/** Reads the day report's settings from the environment. */
export class DaySettingsReader {
  /** The settings, each with its default. */
  static read(
    environment: Record<string, string | undefined>,
    home: string = homedir(),
  ): DaySettings {
    return {
      folder:
        environment.ATLAS_DAY_FOLDER?.trim() ||
        join(home, ".claude", "commander", "days"),
      exportScript:
        environment.ATLAS_DAY_EXPORT?.trim() ||
        DaySettingsReader.installedExport(join(home, ".claude", "plugins")),
    };
  }

  /**
   * The newest commander plugin's `export.ts` under the plugins folder, by
   * version, from any marketplace. Null when none is installed.
   */
  static installedExport(plugins: string): string | null {
    const found: { version: string; path: string }[] = [];
    for (const market of DaySettingsReader.folders(join(plugins, "cache")))
      for (const version of DaySettingsReader.folders(
        join(plugins, "cache", market, "commander"),
      ))
        found.push({
          version,
          path: join(plugins, "cache", market, "commander", version),
        });
    const newest = found
      .filter((f) => existsSync(join(f.path, "scripts", "day", "export.ts")))
      .sort((a, b) => DaySettingsReader.compare(b.version, a.version))[0];
    return newest ? join(newest.path, "scripts", "day", "export.ts") : null;
  }

  /** Orders versions such as 0.24.1 by their numbers. */
  static compare(a: string, b: string): number {
    const left = a.split(".").map(Number);
    const right = b.split(".").map(Number);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const step = (left[i] ?? 0) - (right[i] ?? 0);
      if (step) return Number.isNaN(step) ? a.localeCompare(b) : step;
    }
    return 0;
  }

  /**
   * The folders directly inside a folder, or none when it cannot be read.
   * A folder that is there but cannot be read logs why, and the server
   * still starts, without the day export.
   */
  static folders(path: string): string[] {
    try {
      return readdirSync(path, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "ENOENT" && code !== "ENOTDIR")
        console.warn(`day export: cannot read ${path}`, error);
      return [];
    }
  }
}
