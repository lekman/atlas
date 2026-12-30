// biome-ignore-all lint/suspicious/noImplicitAnyLet: baseline in architecture.json
/**
 * Runs `claude` for one account folder, with `CLAUDE_CONFIG_DIR` set to it
 * (see DefaultFolder for `~/.claude`), and reads who the folder is signed in as. The status output is parsed,
 * never printed, and a folder's `.claude.json` is read for its account
 * only.
 */
import { existsSync } from "node:fs";
import {
  type AuthStatus,
  type Identity,
  readAccountId,
  readAuthStatus,
} from "./accounts";
import { DefaultFolder } from "./default-folder";
import { readIfPresent } from "./files";
import { Stop } from "./stop";

function folderEnvironment(folder: string) {
  return DefaultFolder.environment(folder, DefaultFolder.home());
}

function claudeMissing(error: unknown): never {
  if ((error as { code?: string }).code === "ENOENT")
    throw new Stop(
      "claude is not on PATH. Install Claude Code, then run again.",
    );
  throw error;
}

/** `claude auth status --json` for one folder. Its output is parsed, never printed. */
export function authStatus(folder: string): AuthStatus | null {
  let result;
  try {
    result = Bun.spawnSync(["claude", "auth", "status", "--json"], {
      env: folderEnvironment(folder),
      stdin: "ignore",
      stdout: "pipe",
      stderr: "ignore",
    });
  } catch (error) {
    claudeMissing(error);
  }
  return readAuthStatus(result.stdout.toString());
}

/** Runs a `claude` command in the owner's terminal and gives its exit code. */
export function interactive(folder: string, args: string[]): number {
  try {
    return Bun.spawnSync(["claude", ...args], {
      env: folderEnvironment(folder),
      stdin: "inherit",
      stdout: "inherit",
      stderr: "inherit",
    }).exitCode;
  } catch (error) {
    claudeMissing(error);
  }
}

/**
 * The text of a folder's `.claude.json`, or null when there is none. A file
 * that is there but cannot be read is reported on stderr and read as none,
 * so one damaged folder does not stop `doctor` for every account.
 */
export function folderFile(folder: string): string | null {
  const path = DefaultFolder.file(folder, DefaultFolder.home());
  try {
    return readIfPresent(path);
  } catch (error) {
    console.warn(
      `claude-accounts: cannot read ${path} (${(error as Error).message}), so its account id and address are not known`,
    );
    return null;
  }
}

/** Who a folder is signed in as: its address and account id, or nulls when it is not. */
export function identityOf(name: string, folder: string): Identity {
  const status = existsSync(folder) ? authStatus(folder) : null;
  const text = folderFile(folder);
  return {
    name,
    email: status?.loggedIn ? status.email : null,
    accountId: status?.loggedIn && text ? readAccountId(text) : null,
  };
}
