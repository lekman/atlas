import { homedir } from "node:os";
import { join } from "node:path";

import { Identifier } from "@atlas/core";
import { z } from "zod/v4";

import type { AccountSwitchSettings } from "./account-switch";
import { ruleModes } from "./dispatcher-rules";

/** The accounts file: one Claude Code folder per account, and the switch rule. */
export interface AccountsConfiguration {
  settings: AccountSwitchSettings;
  /** The command that restarts a session under another account, as arguments. */
  launcher?: string[];
}

/**
 * The accounts file, kept outside the repository. Only `accounts` is
 * required; the rule (`switch`) is `off` unless set.
 *
 * ```json
 * {
 *   "accounts": [
 *     { "name": "ultra-a", "directory": "~/.claude-ultra-a" },
 *     { "name": "ultra-b", "directory": "~/.claude-ultra-b" }
 *   ],
 *   "switch": "off",
 *   "launcher": ["/usr/local/bin/claude-session-switch"],
 *   "maxAgeMinutes": 30
 * }
 * ```
 */
const AccountsFile = z
  .object({
    accounts: z
      .array(
        z
          .object({
            name: Identifier,
            directory: z.string().min(1).max(1024),
          })
          .strict(),
      )
      .min(1)
      .max(10),
    switch: z.enum(ruleModes).optional(),
    launcher: z.array(z.string().min(1).max(1024)).min(1).max(20).optional(),
    maxAgeMinutes: z.number().positive().optional(),
  })
  .strict();

/** Reads the accounts file's text. A leading `~/` in a folder is the home folder. */
export function parseAccountsFile(
  text: string,
  home: string = homedir(),
): AccountsConfiguration {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    // biome-ignore lint/style/useErrorCause: fixed in the next commit
    throw new Error("ATLAS_CLAUDE_ACCOUNTS_FILE is not JSON");
  }
  const read = AccountsFile.safeParse(body);
  if (!read.success)
    throw new Error(
      `ATLAS_CLAUDE_ACCOUNTS_FILE does not match its shape: ${read.error.issues
        .map((issue) => issue.path.join(".") || issue.message)
        .join(", ")}`,
    );
  const names = read.data.accounts.map((account) => account.name);
  if (new Set(names).size !== names.length)
    throw new Error("ATLAS_CLAUDE_ACCOUNTS_FILE names an account twice");
  return {
    settings: {
      mode: read.data.switch ?? "off",
      maxAgeMinutes: read.data.maxAgeMinutes ?? 30,
      accounts: read.data.accounts.map(({ name, directory }) => ({
        name,
        directory: directory.startsWith("~/")
          ? join(home, directory.slice(2))
          : directory,
      })),
    },
    ...(read.data.launcher ? { launcher: read.data.launcher } : {}),
  };
}
