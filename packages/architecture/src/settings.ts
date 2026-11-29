import type { Settings } from "./types";

/** Reads `architecture.json`: the adopted folders and the known findings. */
export class SettingsFile {
  /** The settings in the text, or the defaults when there is none. Throws on a malformed file. */
  static parse(text: string | null): Settings {
    if (!text) return { adopted: [], known: {} };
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
    const known = raw.known ?? {};
    for (const [rule, paths] of Object.entries(known))
      for (const [path, count] of Object.entries(paths))
        if (!Number.isInteger(count) || count < 1)
          throw new Error(
            `architecture.json: known ${rule} ${path} must be a whole number above 0`,
          );
    return { adopted, known };
  }
}
