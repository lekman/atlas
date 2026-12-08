import { readFileSync } from "node:fs";

import { MAX_POLL_SECONDS } from "./configuration-data";
import {
  type AccountsConfiguration,
  parseAccountsFile,
} from "./configuration-accounts";

/**
 * Claude Code's session files on this machine. Set `ATLAS_SESSIONS_DIR`
 * to the folder that holds them, usually `~/.claude/sessions`, or
 * `ATLAS_CLAUDE_ACCOUNTS_FILE` to read one folder per account.
 */
export interface SessionsConfiguration {
  /** From `ATLAS_SESSIONS_DIR`. Not read when `accounts` is set. */
  directory?: string;
  /** From `ATLAS_CLAUDE_ACCOUNTS_FILE`: the account folders and the switch rule. */
  accounts?: AccountsConfiguration;
  /** Seconds between reads: `ATLAS_SESSIONS_POLL_SECONDS`, 5 unless set. */
  pollSeconds: number;
  /** Hours a docked agent stays after its session ends: `ATLAS_SESSIONS_FORGET_HOURS`, 24 unless set. */
  forgetHours: number;
}

/**
 * Reads where live agent status comes from, or `undefined` when neither
 * `ATLAS_SESSIONS_DIR` nor `ATLAS_CLAUDE_ACCOUNTS_FILE` is set. The
 * accounts file is read from disk here.
 */
export function readSessions(
  environment: Record<string, string | undefined>,
): SessionsConfiguration | undefined {
  const directory = environment.ATLAS_SESSIONS_DIR?.trim();
  const accountsPath = environment.ATLAS_CLAUDE_ACCOUNTS_FILE?.trim();
  if (!directory && !accountsPath) return undefined;
  const pollSeconds = Number(environment.ATLAS_SESSIONS_POLL_SECONDS ?? 5);
  if (!Number.isFinite(pollSeconds) || pollSeconds < 1)
    throw new Error("ATLAS_SESSIONS_POLL_SECONDS must be 1 or more");
  if (pollSeconds > MAX_POLL_SECONDS)
    throw new Error(
      `ATLAS_SESSIONS_POLL_SECONDS must be at most ${MAX_POLL_SECONDS}`,
    );
  const forgetHours = Number(environment.ATLAS_SESSIONS_FORGET_HOURS ?? 24);
  if (!Number.isFinite(forgetHours) || forgetHours <= 0)
    throw new Error("ATLAS_SESSIONS_FORGET_HOURS must be more than 0");
  const accounts = accountsPath
    ? parseAccountsFile(readFileSync(accountsPath, "utf8"))
    : undefined;
  return {
    ...(directory && !accounts ? { directory } : {}),
    ...(accounts ? { accounts } : {}),
    pollSeconds,
    forgetHours,
  };
}
