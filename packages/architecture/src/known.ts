import type { Finding } from "./types";

/**
 * Findings that exist today are listed with a count for each rule and path.
 * A count may only fall: more findings than the count fail, and fewer ask for
 * the count to be lowered, so it keeps up with the code.
 */
export class Known {
  /** A finding for every known count this branch raised or added, against the counts on main. */
  static raised(
    base: Readonly<Record<string, Readonly<Record<string, number>>>>,
    now: Readonly<Record<string, Readonly<Record<string, number>>>>,
  ): Finding[] {
    const found: Finding[] = [];
    for (const [rule, paths] of Object.entries(now))
      for (const [path, count] of Object.entries(paths)) {
        const before = base[rule]?.[path] ?? 0;
        if (count > before)
          found.push({
            path,
            rule: "known-only-shrinks",
            message: `${rule} is known ${count} times here, up from ${before} on main; fix the finding instead of raising the count.`,
          });
      }
    return found;
  }

  /** The findings left once the known counts are taken off, and any count that needs lowering. */
  static apply(
    findings: readonly Finding[],
    known: Readonly<Record<string, Readonly<Record<string, number>>>>,
  ): Finding[] {
    const groups = new Map<string, Finding[]>();
    for (const f of findings) {
      const key = `${f.rule}\u0000${f.path}`;
      groups.set(key, [...(groups.get(key) ?? []), f]);
    }
    const left: Finding[] = [];
    for (const [key, group] of groups) {
      const [rule, path] = key.split("\u0000") as [string, string];
      const allowed = known[rule]?.[path] ?? 0;
      if (group.length > allowed) left.push(...group);
    }
    for (const [rule, paths] of Object.entries(known))
      for (const [path, count] of Object.entries(paths)) {
        const now = groups.get(`${rule}\u0000${path}`)?.length ?? 0;
        if (now < count)
          left.push({
            path,
            rule: "known-only-shrinks",
            message: `${rule} is known ${count} times here but ${now} remain; lower the count in architecture.json.`,
          });
      }
    return left;
  }
}
