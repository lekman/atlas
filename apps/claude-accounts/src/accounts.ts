/**
 * The pure half of `claude-accounts`: how the accounts file changes and how
 * a folder's MCP servers are copied. Nothing here reads a file or runs a
 * process, so each rule is tested on plain values. The other rules live in
 * the files re-exported below, so the command imports them all from here.
 *
 * The accounts file is the one the Atlas server reads from
 * `ATLAS_CLAUDE_ACCOUNTS_FILE`. Every file written here is checked with the
 * server's own `parseAccountsFile` first, so the two cannot drift.
 */
import { parseAccountsFile } from "@atlas/server/configuration";

import { expandFolder } from "./names";

export {
  checkIdentity,
  duplicateAccounts,
  type Identity,
  type IdentityCheck,
} from "./identity";
export {
  claudeMarkdownImports,
  linkAction,
  perFolderItems,
  sharedItems,
  type LinkAction,
  type Observed,
  type SharedItem,
} from "./links";
export {
  readAccountEmail,
  readAccountId,
  readAuthStatus,
  type AuthStatus,
} from "./login";
export {
  defaultFolder,
  displayFolder,
  expandFolder,
  validAccountName,
  validEmail,
} from "./names";
export {
  accountProblems,
  statusLine,
  statusReport,
  type AccountProblem,
  type AccountStatus,
  type StatusReport,
} from "./status";
export { accountUsageLimit, type SessionTail } from "./usage";

/** The accounts file as stored: kept as read, so fields this script does not use stay. */
export type AccountsFileBody = Record<string, unknown> & {
  accounts: Array<{ name: string; directory: string }>;
};

/**
 * Adds an account to the accounts file, or updates its folder. Every other
 * entry and field stays as it was, the switch mode included. A new file
 * has the switch `off`. The result is checked with the server's parser,
 * and an account whose folder another account already uses is refused.
 */
export function mergeAccount(
  existing: AccountsFileBody | null,
  account: { name: string; directory: string },
  home: string,
): AccountsFileBody {
  const body: AccountsFileBody = existing
    ? { ...existing, accounts: [...existing.accounts] }
    : { accounts: [], switch: "off" };
  const folder = expandFolder(account.directory, home);
  const sharing = body.accounts.find(
    (entry) =>
      entry.name !== account.name &&
      expandFolder(entry.directory, home) === folder,
  );
  if (sharing)
    throw new Error(
      `${sharing.name} already uses ${account.directory}; give each account its own folder`,
    );
  const index = body.accounts.findIndex((entry) => entry.name === account.name);
  const entry = { name: account.name, directory: account.directory };
  if (index === -1) body.accounts.push(entry);
  else body.accounts[index] = entry;
  parseAccountsFile(JSON.stringify(body), home);
  return body;
}

/**
 * Reads the accounts file's text: checked with the server's parser, and
 * kept as written so a later write changes only what it must.
 */
export function readAccountsFile(text: string, home: string) {
  const configuration = parseAccountsFile(text, home);
  const body = JSON.parse(text) as AccountsFileBody;
  return { body, configuration };
}

/** The accounts file serialised the way it is written: two-space JSON and a final new line. */
export function serialiseAccountsFile(body: AccountsFileBody): string {
  return `${JSON.stringify(body, null, 2)}\n`;
}

/**
 * Copies the user-scope MCP servers into a folder's `.claude.json`. The
 * folder's own servers stay; a server of the same name is replaced by the
 * one from the home file. `oauthAccount` and every other field are kept.
 */
export function copyMcpServers(
  folderFile: Record<string, unknown>,
  homeServers: unknown,
): { file: Record<string, unknown>; copied: number } {
  if (!homeServers || typeof homeServers !== "object")
    return { file: folderFile, copied: 0 };
  const own =
    folderFile.mcpServers && typeof folderFile.mcpServers === "object"
      ? (folderFile.mcpServers as Record<string, unknown>)
      : {};
  const servers = homeServers as Record<string, unknown>;
  return {
    file: { ...folderFile, mcpServers: { ...own, ...servers } },
    copied: Object.keys(servers).length,
  };
}
