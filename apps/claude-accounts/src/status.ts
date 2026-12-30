/**
 * The `status` report: each account's login, usage limit and live
 * sessions, and whether the owner is needed.
 */
import type { UsageLimit } from "@atlas/collector";

import { CachedUsage, type CachedUsageReport } from "./cached-usage";

/** Why an account needs the owner. */
export const accountProblems = [
  "folder-missing",
  "logged-out",
  "status-failed",
] as const;

/** One of `accountProblems`. */
export type AccountProblem = (typeof accountProblems)[number];

/** One account as `status --json` reports it. */
export interface AccountStatus {
  name: string;
  /** The account folder, with `~/` expanded. */
  directory: string;
  loggedIn: boolean;
  /** The address the folder is signed in as, or null when logged out. */
  email: string | null;
  /** The usage limit that holds now, or null. */
  usageLimit: UsageLimit | null;
  /**
   * The share of each window used, as Claude Code last read it into the
   * folder's `.claude.json`; absent when it never did. Read with no session.
   */
  usage?: CachedUsageReport;
  /** Sessions whose record is in this folder and whose process is alive. */
  liveSessions: number;
  /** Why this account needs the owner, or null. */
  problem: AccountProblem | null;
}

/** The whole `status --json` output. `version` changes only when a field changes meaning or is removed. */
export interface StatusReport {
  version: 1;
  checkedAt: string;
  accountsFile: string;
  /** True when an account is logged out or cannot be read, or every account is limited. */
  needsOwner: boolean;
  /** One plain sentence for each reason `needsOwner` is true. */
  reasons: string[];
  accounts: AccountStatus[];
}

/** Puts the accounts together and says whether the owner is needed. */
export function statusReport(
  accounts: readonly AccountStatus[],
  accountsFile: string,
  now: Date,
): StatusReport {
  const reasons: string[] = [];
  for (const account of accounts) {
    if (account.problem === "folder-missing")
      reasons.push(
        `${account.name}: the folder ${account.directory} is missing`,
      );
    else if (account.problem === "logged-out")
      reasons.push(
        `${account.name} is not logged in; run claude-accounts login ${account.name}`,
      );
    else if (account.problem === "status-failed")
      reasons.push(`${account.name}: claude auth status did not answer`);
  }
  if (accounts.length > 0 && accounts.every((account) => account.usageLimit))
    reasons.push("Every account is at a usage limit");
  return {
    version: 1,
    checkedAt: now.toISOString(),
    accountsFile,
    needsOwner: reasons.length > 0,
    reasons,
    accounts: [...accounts],
  };
}

/** A reset time for a person: the day and the time on this machine's clock. */
function resetText(resetsAt: string | null): string {
  if (!resetsAt) return "no reset time given";
  const at = new Date(resetsAt);
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(at);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
  return `resets ${day} ${time}`;
}

const LIMIT_WORDS = {
  session: "session limit",
  weekly: "weekly limit",
  other: "usage limit",
} as const;

/** One line for a person, per account. */
export function statusLine(account: AccountStatus): string {
  const login =
    account.problem === "folder-missing"
      ? "folder missing"
      : account.problem === "status-failed"
        ? "login unknown"
        : account.loggedIn
          ? `logged in as ${account.email ?? "an unknown address"}`
          : "NOT logged in";
  const limit = account.usageLimit
    ? `${LIMIT_WORDS[account.usageLimit.kind]}, ${resetText(account.usageLimit.resetsAt)}`
    : "no usage limit";
  const used = account.usage ? `${CachedUsage.words(account.usage)}; ` : "";
  const sessions = `${account.liveSessions} live session${account.liveSessions === 1 ? "" : "s"}`;
  return `${account.name}: ${login}; ${limit}; ${used}${sessions}`;
}
