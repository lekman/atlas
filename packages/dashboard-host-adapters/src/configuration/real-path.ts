import { realpathSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";

/** Paths as Python's `Path(p).expanduser().resolve()` gives them. */
export class RealPath {
  /** `~` or `~/…` from the home folder, then absolute, with links followed as far as the path exists. */
  static of(path: string, home: string, cwd = process.cwd()): string {
    const expanded =
      path === "~"
        ? home
        : path.startsWith("~/")
          ? `${home}/${path.slice(2)}`
          : path;
    const absolute = isAbsolute(expanded) ? expanded : `${cwd}/${expanded}`;
    return RealPath.walk(absolute);
  }

  /**
   * Follows the path one part at a time, as Python's resolve(strict=False)
   * does. A link is followed before the next `..` applies, so `link/..` is
   * the folder that holds the link's target. Parts past the first missing
   * one are added as they are.
   */
  private static walk(absolute: string): string {
    let current = "/";
    for (const part of absolute.split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") {
        current = dirname(current);
        continue;
      }
      current = RealPath.real(join(current, part));
    }
    return current;
  }

  /** The real path of `path`, or `path` itself when it does not exist. */
  private static real(path: string): string {
    try {
      return realpathSync(path);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "ENOENT" && code !== "ENOTDIR") throw error;
      return path;
    }
  }
}
