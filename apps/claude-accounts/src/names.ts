/**
 * Account names, addresses and folders as the command line and the
 * accounts file write them.
 */
import { Identifier } from "@atlas/core";

/** Whether a name can be an account name in the accounts file. */
export function validAccountName(name: string): boolean {
  return Identifier.safeParse(name).success && name.length <= 64;
}

/** A plain check that an address looks like one. The login page checks the rest. */
export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

/** A folder written as the accounts file shows it: `~/…` when it is under the home folder. */
export function displayFolder(folder: string, home: string): string {
  const base = home.replace(/\/+$/, "");
  return folder.startsWith(`${base}/`)
    ? `~/${folder.slice(base.length + 1)}`
    : folder;
}

/** A folder as given on the command line, with a leading `~/` as the home folder. */
export function expandFolder(folder: string, home: string): string {
  return folder === "~"
    ? home
    : folder.startsWith("~/")
      ? `${home.replace(/\/+$/, "")}/${folder.slice(2)}`
      : folder;
}

/** The default folder for an account: `~/.claude-<name>`. */
export function defaultFolder(name: string, home: string): string {
  return `${home.replace(/\/+$/, "")}/.claude-${name}`;
}
