/**
 * The default account folder, `~/.claude`, which Claude Code uses when
 * `CLAUDE_CONFIG_DIR` is not set. Its settings file is `~/.claude.json` in
 * the home folder, not inside the folder, and setting `CLAUDE_CONFIG_DIR`
 * to it makes Claude Code look inside the folder instead and report it
 * signed out. Every other folder keeps `.claude.json` inside itself.
 */
import { homedir } from "node:os";
import { join, resolve } from "node:path";

/** Where a folder's settings file is, and how to run `claude` for it. */
export class DefaultFolder {
  /** The home folder the command runs for, as `main` reads it. */
  static home(): string {
    return process.env.HOME || homedir();
  }

  /** Whether `folder` is the default folder of `home`. */
  static is(folder: string, home: string): boolean {
    return resolve(folder) === resolve(home, ".claude");
  }

  /** The folder's settings file: `~/.claude.json` for the default folder. */
  static file(folder: string, home: string): string {
    return DefaultFolder.is(folder, home)
      ? join(home, ".claude.json")
      : join(folder, ".claude.json");
  }

  /** The environment for `claude`: `CLAUDE_CONFIG_DIR` set, except for the default folder. */
  static environment(
    folder: string,
    home: string,
    base: Record<string, string | undefined> = process.env,
  ): Record<string, string | undefined> {
    const { CLAUDE_CONFIG_DIR: _unused, ...rest } = base;
    return DefaultFolder.is(folder, home)
      ? rest
      : { ...rest, CLAUDE_CONFIG_DIR: folder };
  }
}
