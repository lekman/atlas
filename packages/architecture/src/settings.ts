import type { Settings } from "./types";
import { Warnings } from "./warnings";

/** Reads `architecture.json`: the adopted folders, the known findings, the allowed warnings and the Biome baseline. */
export class SettingsFile {
  /** The settings in the text, or the defaults when there is none. Throws on a malformed file. */
  static parse(text: string | null): Settings {
    if (!text) return { adopted: [], known: {}, warnings: {}, baseline: {} };
    const raw = JSON.parse(text) as Partial<Settings>;
    if (raw.adopted !== undefined && !Array.isArray(raw.adopted))
      throw new Error(
        "architecture.json: adopted must be a list of folder globs",
      );
    const adopted = raw.adopted ?? [];
    if (!adopted.every((glob) => typeof glob === "string"))
      throw new Error(
        "architecture.json: adopted must be a list of folder globs",
      );
    const known = SettingsFile.counts("known", raw.known);
    const warnings = SettingsFile.counts("warnings", raw.warnings);
    for (const rule of Object.keys(warnings))
      if (!Warnings.RULES.includes(rule))
        throw new Error(
          `architecture.json: warnings may hold ${Warnings.RULES.join(", ")}, not ${rule}`,
        );
    return {
      adopted,
      known,
      warnings,
      baseline: SettingsFile.baseline(raw.baseline),
    };
  }

  /** The baseline: for each rule, a list of paths. Throws on any other shape. */
  static baseline(raw: unknown): Record<string, string[]> {
    const list = (raw ?? {}) as Record<string, unknown>;
    for (const [rule, paths] of Object.entries(list))
      if (!Array.isArray(paths) || !paths.every((p) => typeof p === "string"))
        throw new Error(
          `architecture.json: baseline ${rule} must be a list of paths`,
        );
    return list as Record<string, string[]>;
  }

  /** Counts by rule and path, each a whole number above 0. Throws on any other. */
  static counts(
    name: string,
    raw: Record<string, Record<string, number>> | undefined,
  ): Record<string, Record<string, number>> {
    const counts = raw ?? {};
    for (const [rule, paths] of Object.entries(counts))
      for (const [path, count] of Object.entries(paths))
        if (!Number.isInteger(count) || count < 1)
          throw new Error(
            `architecture.json: ${name} ${rule} ${path} must be a whole number above 0`,
          );
    return counts;
  }
}
