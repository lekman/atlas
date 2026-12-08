import type { Finding } from "./types";

type Counts = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** The findings that fail the check, and those that stay warnings. */
export interface Split {
  failing: Finding[];
  warnings: Finding[];
}

/**
 * Rules that Atlas holds as warnings until the files that break them are
 * refactored. `architecture.json` lists, for each such rule, the files that
 * still break it and how many times. A listed file keeps up to its count as
 * warnings, so a pull request that touches it is not blocked. A file that is
 * not listed fails on its first finding, so new code follows the rule. A count
 * may only fall: a file the run checked with fewer findings asks for its count
 * to be lowered, and a listed file that is gone asks for its entry to go.
 */
export class Warnings {
  /** The rules a count may hold. Every other rule fails on its first finding. */
  static readonly RULES: readonly string[] = [
    "barrel-only-reexports",
    "logic-static-classes",
    "noFloatingPromises",
    "noMisusedPromises",
  ];

  /** Splits the findings into those that fail and those the counts allow as warnings. */
  static split(
    findings: readonly Finding[],
    counts: Counts,
    checked: readonly string[],
    present: (path: string) => boolean,
  ): Split {
    const groups = new Map<string, Finding[]>();
    for (const f of findings) {
      const key = `${f.rule}\u0000${f.path}`;
      groups.set(key, [...(groups.get(key) ?? []), f]);
    }
    const split: Split = { failing: [], warnings: [] };
    for (const [key, group] of groups) {
      const [rule, path] = key.split("\u0000") as [string, string];
      const allowed = counts[rule]?.[path] ?? 0;
      if (group.length > allowed) split.failing.push(...group);
      else split.warnings.push(...group);
    }
    const ran = new Set(checked);
    for (const [rule, paths] of Object.entries(counts))
      for (const [path, count] of Object.entries(paths)) {
        const now = groups.get(`${rule}\u0000${path}`)?.length ?? 0;
        if (!present(path))
          split.failing.push({
            path,
            rule: "warnings-only-shrink",
            message: `${rule} is allowed ${count} warnings here but the file is gone; remove it from warnings in architecture.json.`,
          });
        else if (ran.has(path) && now < count)
          split.failing.push({
            path,
            rule: "warnings-only-shrink",
            message: `${rule} is allowed ${count} warnings here but ${now} remain; lower the count in architecture.json.`,
          });
      }
    return split;
  }

  /** A finding for every warning count this branch raised or added, against the counts on main. */
  static raised(base: Counts, now: Counts): Finding[] {
    const found: Finding[] = [];
    for (const [rule, paths] of Object.entries(now))
      for (const [path, count] of Object.entries(paths)) {
        const before = base[rule]?.[path] ?? 0;
        if (count > before)
          found.push({
            path,
            rule: "warnings-only-shrink",
            message: `${rule} is allowed ${count} warnings here, up from ${before} on main; fix the finding instead of raising the count.`,
          });
      }
    return found;
  }

  /** The files whose count on main is higher than on this branch, or gone from it. */
  static lowered(base: Counts, now: Counts): string[] {
    const paths = new Set<string>();
    for (const [rule, counts] of Object.entries(base))
      for (const [path, count] of Object.entries(counts))
        if ((now[rule]?.[path] ?? 0) < count) paths.add(path);
    return [...paths].sort();
  }

  /** How many warnings the counts allow, by rule. */
  static totals(counts: Counts): Record<string, number> {
    return Object.fromEntries(
      Object.entries(counts).map(([rule, paths]) => [
        rule,
        Object.values(paths).reduce((sum, n) => sum + n, 0),
      ]),
    );
  }
}
