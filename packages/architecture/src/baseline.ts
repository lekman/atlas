import type { Finding } from "./types";

/** The rules a file may still break, by rule and then path. */
export type BaselineList = Readonly<Record<string, readonly string[]>>;

/** One `biome-ignore-all` line: the rule it turns off and the reason it gives. */
interface Suppression {
  rule: string;
  reason: string;
}

const MARK = "biome-ignore-all lint/";

/** The suppression on one line, read without a regular expression that can backtrack. */
function parse(line: string): Suppression | null {
  const start = line.trimStart();
  if (!start.startsWith("//") && !start.startsWith("/*")) return null;
  const body = start.slice(2).trimStart();
  if (!body.startsWith(MARK)) return null;
  const rest = body.slice(MARK.length);
  const colon = rest.indexOf(":");
  if (colon < 1) return null;
  let reason = rest.slice(colon + 1).trim();
  if (reason.endsWith("*/")) reason = reason.slice(0, -2).trimEnd();
  return { rule: rest.slice(0, colon), reason };
}

/**
 * The Biome findings that existed when the full preset was turned on. Biome
 * cannot turn off one plugin rule for one file from its configuration, so a
 * listed file opens with a `biome-ignore-all` line for each rule it still
 * breaks, and `architecture.json` lists the same pairs in one place. The list
 * may only shrink: a line that is not listed, or a pair that main did not
 * have, fails. When a file is fixed, Biome reports its line as unused, so the
 * line and its entry go together.
 */
export class Baseline {
  /** The reason every baseline line gives, so a reader finds the list. */
  static readonly REASON = "baseline in architecture.json";

  /** The `biome-ignore-all` lines in a file. */
  static suppressions(text: string): Suppression[] {
    return text.split("\n").flatMap((line) => {
      const found = parse(line);
      return found ? [found] : [];
    });
  }

  /** The file without its baseline lines, so they do not count towards its length. */
  static strip(text: string): string {
    return text
      .split("\n")
      .filter((line) => parse(line)?.reason !== Baseline.REASON)
      .join("\n");
  }

  /** Findings where the files' baseline lines and the list disagree. */
  static check(
    list: BaselineList,
    files: readonly string[],
    read: (path: string) => string,
  ): Finding[] {
    const found: Finding[] = [];
    const lines = new Set<string>();
    for (const path of files.filter((f) => /\.(tsx?|css)$/.test(f)))
      for (const s of Baseline.suppressions(read(path))) {
        if (s.reason !== Baseline.REASON)
          found.push(Baseline.wholeFile(path, s.rule));
        else if (!list[s.rule]?.includes(path))
          found.push(Baseline.unlisted(path, s.rule));
        else lines.add(`${s.rule}\u0000${path}`);
      }
    for (const [rule, paths] of Object.entries(list))
      for (const path of paths)
        if (!lines.has(`${rule}\u0000${path}`))
          found.push({
            path,
            rule: "baseline-only-shrinks",
            message: `is listed for ${rule} in the baseline but has no biome-ignore-all line for it; remove the entry from architecture.json.`,
          });
    return found;
  }

  /** A finding for every pair this branch added to the list, against main's. */
  static raised(base: BaselineList, now: BaselineList): Finding[] {
    return Object.entries(now).flatMap(([rule, paths]) =>
      paths
        .filter((path) => !base[rule]?.includes(path))
        .map((path) => ({
          path,
          rule: "baseline-only-shrinks",
          message: `is in the baseline for ${rule}, which main does not list; fix the finding instead of adding to the baseline.`,
        })),
    );
  }

  private static wholeFile(path: string, rule: string): Finding {
    return {
      path,
      rule: "baseline-only-shrinks",
      message: `turns off ${rule} for the whole file; biome-ignore-all is kept for the baseline, so suppress one line with biome-ignore and a reason.`,
    };
  }

  private static unlisted(path: string, rule: string): Finding {
    return {
      path,
      rule: "baseline-only-shrinks",
      message: `has a baseline line for ${rule} that architecture.json does not list; fix the finding and remove the line.`,
    };
  }
}
