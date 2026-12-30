// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * The `status` and `doctor` commands. Both read every account and print a
 * line each, and both exit 1 when something needs the owner.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import {
  type AccountStatus,
  accountUsageLimit,
  duplicateAccounts,
  type Identity,
  linkAction,
  statusLine,
  statusReport,
} from "./accounts";
import { CachedUsage } from "./cached-usage";
import { authStatus, identityOf } from "./claude";
import { DefaultFolder } from "./default-folder";
import { readJsonObject, requireAccounts } from "./files";
import { linkedItems, observe, sharedFolder, wanted } from "./folder";
import { readSessions } from "./sessions";

/** `claude-accounts status`: each account's login, limit and live sessions. Gives the exit code. */
export function status(
  json: boolean,
  accountsPath: string,
  home: string,
): number {
  const { configuration } = requireAccounts(accountsPath, home);
  const now = new Date();
  const accounts: AccountStatus[] = configuration.settings.accounts.map(
    ({ name, directory }) => {
      if (!existsSync(directory))
        return {
          name,
          directory,
          loggedIn: false,
          email: null,
          usageLimit: null,
          liveSessions: 0,
          problem: "folder-missing",
        };
      const auth = authStatus(directory);
      const sessions = readSessions(directory);
      // What Claude Code last read for the account, so it shows with no session running.
      const usage = CachedUsage.read(
        readJsonObject(DefaultFolder.file(directory, home)),
        now,
      );
      return {
        name,
        directory,
        loggedIn: auth?.loggedIn ?? false,
        email: auth?.email ?? null,
        usageLimit:
          accountUsageLimit(sessions.tails, now) ?? CachedUsage.limit(usage),
        ...(usage ? { usage } : {}),
        liveSessions: sessions.live,
        problem: !auth ? "status-failed" : auth.loggedIn ? null : "logged-out",
      };
    },
  );
  const report = statusReport(accounts, accountsPath, now);
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    for (const account of report.accounts) console.log(statusLine(account));
    for (const reason of report.reasons) console.log(`Needs you: ${reason}`);
  }
  return report.needsOwner ? 1 : 0;
}

/** `claude-accounts doctor`: checks folders, links, logins and duplicates. Gives the exit code. */
export function doctor(accountsPath: string, home: string): number {
  const results: Array<{ ok: boolean; text: string }> = [];
  const check = (ok: boolean, text: string) => results.push({ ok, text });
  const { configuration } = requireAccounts(accountsPath, home);
  check(true, `the accounts file ${accountsPath} is valid`);
  const accounts = configuration.settings.accounts;
  const folders = new Map<string, string>();
  for (const account of accounts) {
    const other = folders.get(account.directory);
    if (other)
      check(
        false,
        `${account.name} and ${other} use the same folder ${account.directory}`,
      );
    folders.set(account.directory, account.name);
  }
  const shared = sharedFolder(home);
  const items = linkedItems(shared).filter((item) => wanted(item, shared));
  const identities: Identity[] = [];
  for (const account of accounts) {
    if (!existsSync(account.directory)) {
      check(
        false,
        `${account.name}: the folder ${account.directory} is missing`,
      );
      continue;
    }
    const broken = items.filter((item) => {
      const path = join(account.directory, item.name);
      const target = join(shared, item.name);
      return linkAction(observe(path), target) !== "keep" || !existsSync(path);
    });
    check(
      broken.length === 0,
      broken.length === 0
        ? `${account.name}: ${items.length} shared links intact`
        : `${account.name}: links missing or wrong: ${broken.map((item) => item.name).join(", ")}`,
    );
    const identity = identityOf(account.name, account.directory);
    identities.push(identity);
    check(
      identity.email !== null,
      identity.email
        ? `${account.name}: logged in as ${identity.email}`
        : `${account.name}: NOT logged in; run claude-accounts login ${account.name}`,
    );
  }
  const pairs = duplicateAccounts(identities);
  check(
    pairs.length === 0,
    pairs.length === 0
      ? "every folder is on its own account"
      : pairs
          .map(([left, right]) => `${left} and ${right} are on one account`)
          .join("; "),
  );
  for (const result of results)
    console.log(`${result.ok ? "ok  " : "FAIL"} ${result.text}`);
  return results.every((result) => result.ok) ? 0 : 1;
}
