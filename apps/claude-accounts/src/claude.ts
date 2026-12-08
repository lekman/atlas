/**
 * Runs `claude` for one account folder, with `CLAUDE_CONFIG_DIR` set to it,
 * and reads who the folder is signed in as. The status output is parsed,
 * never printed, and a folder's `.claude.json` is read for its account
 * only.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  readAccountId,
  readAuthStatus,
  type AuthStatus,
  type Identity,
} from "./accounts";
import { Stop } from "./stop";

function folderEnvironment(folder: string) {
  return { ...process.env, CLAUDE_CONFIG_DIR: folder };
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

/** The text of a folder's `.claude.json`, or null when it cannot be read. */
export function folderFile(folder: string): string | null {
  const path = join(folder, ".claude.json");
  try {
    return readFileSync(path, "utf8");
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved unchanged; the next commit reports the error
  } catch {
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
