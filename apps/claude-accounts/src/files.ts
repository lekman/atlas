/**
 * The files `claude-accounts` reads and writes itself: the accounts file
 * and a folder's JSON settings. Every write goes through a temporary file
 * and a rename, readable by its owner only.
 */

import { randomUUID } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";

import { expandFolder, readAccountsFile } from "./accounts";
import { Stop } from "./stop";

/** The accounts file as read: its stored body and the server's reading of it. */
export type LoadedAccounts = ReturnType<typeof readAccountsFile>;

/**
 * Where the accounts file is: the `--accounts-file` flag, else
 * `ATLAS_CLAUDE_ACCOUNTS_FILE`, else `~/.config/atlas/claude-accounts.json`.
 */
export function accountsFilePath(
  flag: string | undefined,
  home: string,
  environment: NodeJS.ProcessEnv = process.env,
): string {
  return resolve(
    expandFolder(
      flag ||
        environment.ATLAS_CLAUDE_ACCOUNTS_FILE?.trim() ||
        join(home, ".config", "atlas", "claude-accounts.json"),
      home,
    ),
  );
}

/**
 * Writes a file through a temporary file and a rename, readable by its owner
 * only. The temporary file has a random name and is made new, so a file or
 * link already at that path is never written through.
 */
export function writeAtomically(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${process.pid}.${randomUUID()}.temporary`;
  writeFileSync(temporary, text, { mode: 0o600, flag: "wx" });
  chmodSync(temporary, 0o600);
  renameSync(temporary, path);
}

/** A file's text, or null when there is no file. Read once, without checking first. */
export function readIfPresent(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT") return null;
    throw error;
  }
}

/** A JSON object from a file, or null when there is no file. Anything else stops the command. */
export function readJsonObject(path: string): Record<string, unknown> | null {
  const text = readIfPresent(path);
  if (text === null) return null;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch (error) {
    throw new Stop(`${path} is not JSON. Fix it by hand, then run again.`, {
      cause: error,
    });
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new Stop(`${path} is not a JSON object`);
  return body as Record<string, unknown>;
}

/** The accounts file, or null when there is none. A file that is not valid stops the command. */
export function loadAccounts(
  path: string,
  home: string,
): LoadedAccounts | null {
  const text = readIfPresent(path);
  if (text === null) return null;
  try {
    return readAccountsFile(text, home);
  } catch (error) {
    throw new Stop(
      `The accounts file ${path} is not valid (${(error as Error).message}). Fix it by hand, then run again.`,
      { cause: error },
    );
  }
}

/** The accounts file, or a stop that says to run `add` first. */
export function requireAccounts(path: string, home: string): LoadedAccounts {
  const accounts = loadAccounts(path, home);
  if (!accounts)
    throw new Stop(
      `There is no accounts file at ${path}. Run claude-accounts add first.`,
    );
  return accounts;
}
