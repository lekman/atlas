#!/usr/bin/env bun
// biome-ignore-all lint/suspicious/noImplicitAnyLet: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * claude-accounts: registers each Claude subscription in its own
 * `CLAUDE_CONFIG_DIR` folder, and writes the accounts file the Atlas server
 * reads from `ATLAS_CLAUDE_ACCOUNTS_FILE`. The owner runs it by hand.
 *
 *   claude-accounts add <name> --email <address> [--folder <path>]
 *   claude-accounts login <name> [--email <address>]
 *   claude-accounts status [--json]
 *   claude-accounts doctor
 *
 * Every command takes `--accounts-file <path>`. Without it the file is
 * `ATLAS_CLAUDE_ACCOUNTS_FILE`, or `~/.config/atlas/claude-accounts.json`.
 *
 * It never reads, prints or copies a login token: from `claude auth status
 * --json` it keeps `loggedIn` and `email`, and from a folder's `.claude.json`
 * it reads `oauthAccount.accountUuid` and `emailAddress` only. It never
 * opens `.credentials.json` or the Keychain.
 */
import { homedir } from "node:os";
import { parseArgs } from "node:util";

import { accountsFilePath } from "./files";
import { add, login } from "./register";
import { doctor, status } from "./report";
import { Stop } from "./stop";

const USAGE = `Usage:
  claude-accounts add <name> --email <address> [--folder <path>]
  claude-accounts login <name> [--email <address>]
  claude-accounts status [--json]
  claude-accounts doctor
Every command takes --accounts-file <path>.`;

const HOME = process.env.HOME || homedir();

function main(argv: string[]): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        email: { type: "string" },
        folder: { type: "string" },
        "accounts-file": { type: "string" },
        json: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    console.error(`${(error as Error).message}\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  const [command, name, ...rest] = positionals;
  if (values.help || !command) {
    console.log(USAGE);
    return values.help ? 0 : 2;
  }
  const accountsPath = accountsFilePath(values["accounts-file"], HOME);
  try {
    if (rest.length)
      throw new Stop(`Unexpected argument: ${rest[0]}\n${USAGE}`);
    switch (command) {
      case "add":
        add(name, values.email, values.folder, accountsPath, HOME);
        return 0;
      case "login":
        login(name, values.email, accountsPath, HOME);
        return 0;
      case "status":
        if (name) throw new Stop(`status takes no name\n${USAGE}`);
        return status(values.json ?? false, accountsPath, HOME);
      case "doctor":
        if (name) throw new Stop(`doctor takes no name\n${USAGE}`);
        return doctor(accountsPath, HOME);
      default:
        console.error(`Unknown command: ${command}\n${USAGE}`);
        return 2;
    }
  } catch (error) {
    if (error instanceof Stop) {
      console.error(error.message);
      return 1;
    }
    console.error(
      `claude-accounts failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
}

process.exit(main(process.argv.slice(2)));
