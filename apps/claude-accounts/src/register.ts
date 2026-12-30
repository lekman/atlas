/**
 * The `add` and `login` commands. `add` makes an account's folder and
 * links, signs it in, copies the MCP servers and writes the accounts file.
 * `login` signs an account's folder in again.
 */
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

import {
  type AccountsFileBody,
  copyMcpServers,
  defaultFolder,
  displayFolder,
  expandFolder,
  mergeAccount,
  readAccountEmail,
  serialiseAccountsFile,
  validAccountName,
  validEmail,
} from "./accounts";
import { folderFile } from "./claude";
import {
  loadAccounts,
  readIfPresent,
  readJsonObject,
  requireAccounts,
  writeAtomically,
} from "./files";
import { makeLinks } from "./folder";
import { OnboardingKeys } from "./onboarding-keys";
import { signIn } from "./sign-in";
import { Stop } from "./stop";

/**
 * Step 4 of add: the user-scope MCP servers and the first-run keys (see
 * OnboardingKeys), from `~/.claude.json` into the folder's own file, so
 * Claude Code starts there past onboarding.
 */
export function copyServers(folder: string, home: string): string {
  const homeFile = readJsonObject(join(home, ".claude.json"));
  const path = join(folder, ".claude.json");
  const own = readJsonObject(path) ?? {};
  const servers = copyMcpServers(own, homeFile?.mcpServers);
  const { file, carried } = OnboardingKeys.carry(servers.file, homeFile);
  const copied = servers.copied;
  if (copied > 0 || carried > 0)
    writeAtomically(path, `${JSON.stringify(file, null, 2)}\n`);
  const onboarding = carried
    ? `, ${carried} first-run setting${carried === 1 ? "" : "s"} carried`
    : "";
  return `${copied} MCP server${copied === 1 ? "" : "s"} copied${onboarding}`;
}

/** `claude-accounts add`: registers one account and prints a line per step. */
export function add(
  name: string | undefined,
  email: string | undefined,
  folderFlag: string | undefined,
  accountsPath: string,
  home: string,
) {
  if (!name || !validAccountName(name))
    throw new Stop(
      "Give the account a name of lower-case words joined by hyphens, such as ultra-a.",
    );
  if (!email || !validEmail(email))
    throw new Stop(
      "Give the account's address with --email, such as you@example.com.",
    );
  const folder = resolve(
    expandFolder(folderFlag ?? defaultFolder(name, home), home),
  );
  const accounts = loadAccounts(accountsPath, home);
  const directory = displayFolder(folder, home);
  let body: AccountsFileBody;
  try {
    body = mergeAccount(accounts?.body ?? null, { name, directory }, home);
  } catch (error) {
    throw new Stop((error as Error).message, { cause: error });
  }
  const say = (line: string) => console.log(`${name}: ${line}`);
  say(makeLinks(folder, home));
  say(
    signIn(
      name,
      folder,
      email,
      accounts?.configuration.settings.accounts ?? [],
      false,
    ),
  );
  say(copyServers(folder, home));
  const text = serialiseAccountsFile(body);
  const unchanged = readIfPresent(accountsPath) === text;
  if (!unchanged) writeAtomically(accountsPath, text);
  say(
    `${unchanged ? "already in" : "written to"} ${accountsPath} (switch ${String(body.switch ?? "off")})`,
  );
}

/** `claude-accounts login`: signs an account's folder in again, on the address it had. */
export function login(
  name: string | undefined,
  email: string | undefined,
  accountsPath: string,
  home: string,
) {
  const { configuration } = requireAccounts(accountsPath, home);
  const account = configuration.settings.accounts.find(
    (entry) => entry.name === name,
  );
  if (!account)
    throw new Stop(
      `There is no account ${name ?? "(no name)"} in ${accountsPath}. Run claude-accounts add first.`,
    );
  if (email && !validEmail(email))
    throw new Stop(
      "Give the account's address with --email, such as you@example.com.",
    );
  if (!existsSync(account.directory))
    throw new Stop(
      `The folder ${account.directory} is missing. Run claude-accounts add ${account.name} again.`,
    );
  const before = folderFile(account.directory);
  const expected = email ?? (before ? readAccountEmail(before) : null);
  console.log(
    `${account.name}: ${signIn(account.name, account.directory, expected, configuration.settings.accounts, true)}`,
  );
}
