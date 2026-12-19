import { Baseline } from "./baseline";

/** Reads one file: its text, or null when it is not there. */
export type ReadFile = (path: string) => string | null;

/** Lays a file out as Biome would: its text, or null when Biome cannot. */
export type LayOut = (path: string, text: string) => string | null;

/**
 * Files whose change on a branch is only layout: Biome's formatter, its
 * import order, or baseline lines. They do not count as touched, so a pull
 * request that reformats the repository does not hold every file it
 * reformats to the rule. Any other change, even one character, counts.
 */
export class Reformatted {
  /** The paths whose change is more than layout. */
  static touched(
    paths: readonly string[],
    before: ReadFile,
    now: ReadFile,
    layOut: LayOut,
  ): string[] {
    return paths.filter((path) => !Reformatted.only(path, before, now, layOut));
  }

  /**
   * Whether the file on main and the file now are the same once Biome lays
   * out both, baseline lines aside. Both sides are laid out, because taking
   * the baseline lines away can leave a blank line Biome would remove.
   */
  static only(
    path: string,
    before: ReadFile,
    now: ReadFile,
    layOut: LayOut,
  ): boolean {
    if (!/\.(tsx?|css|jsonc?)$/.test(path)) return false;
    const old = before(path);
    const current = now(path);
    if (old === null || current === null) return false;
    const main = layOut(path, Baseline.strip(old));
    return main !== null && main === layOut(path, Baseline.strip(current));
  }
}
