import { realpathSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

/** Paths as Python's `Path(p).expanduser().resolve()` gives them. */
export class RealPath {
  /** `~` or `~/…` from the home folder, then absolute, with links followed as far as the path exists. */
  static of(path: string, home: string): string {
    const expanded =
      path === "~"
        ? home
        : path.startsWith("~/")
          ? join(home, path.slice(2))
          : path;
    return RealPath.resolved(resolve(expanded));
  }

  /** The real path of the longest part that exists, with the rest added as it is (resolve(strict=False)). */
  private static resolved(path: string): string {
    let real: string | null = null;
    try {
      real = realpathSync(path);
    } catch (error) {
      if (
        (error as { code?: string }).code !== "ENOENT" &&
        (error as { code?: string }).code !== "ENOTDIR"
      )
        throw error;
    }
    if (real !== null) return real;
    const parent = dirname(path);
    return parent === path
      ? path
      : join(RealPath.resolved(parent), basename(path));
  }
}
