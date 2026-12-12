import { readFileSync } from "node:fs";
import { z } from "zod/v4";

const OwnerName = z.string().regex(/^[A-Za-z0-9-]{1,39}$/);

/**
 * One owner an account reads. gh-events writes `{name, kind, client, …}`;
 * a plain name is read too.
 */
const Owner = z.union([
  OwnerName,
  z.object({ name: OwnerName }).transform((owner) => owner.name),
]);

/** gh-events' configuration, as far as the cards need it: each account and the owners it reads. */
const AccountsFile = z.object({
  accounts: z.array(
    z.object({
      login: z.string().regex(/^[A-Za-z0-9_-]{1,39}$/),
      owners: z.array(Owner).default([]),
    }),
  ),
});

/** The GitHub owners Atlas knows, each with the account that reads it. */
export interface KnownOwners {
  /** Every owner, as gh-events spells it. */
  owners: string[];
  /** The account that reads `owner`, or null for gh's own account. */
  loginOf(owner: string): string | null;
}

/** Reads the owners Atlas knows from gh-events' configuration. */
export class PullRequestAccounts {
  /**
   * The owners in the file at `path`. A missing or unreadable file gives
   * none, so only references with their owner written out are read.
   */
  static read(
    path: string,
    readText: (path: string) => string = (file) => readFileSync(file, "utf8"),
  ): KnownOwners {
    let raw: unknown;
    try {
      raw = JSON.parse(readText(path));
    } catch (error) {
      console.warn(
        "pull request cards: gh-events' accounts file could not be read, so only owner/name#12 references are read",
        error instanceof Error ? error.message : String(error),
      );
      return PullRequestAccounts.of([]);
    }
    const parsed = AccountsFile.safeParse(raw);
    return PullRequestAccounts.of(parsed.success ? parsed.data.accounts : []);
  }

  /** The owners of these accounts; the first account to name an owner reads it. */
  static of(accounts: { login: string; owners: string[] }[]): KnownOwners {
    const logins = new Map<string, { owner: string; login: string }>();
    for (const { login, owners } of accounts)
      for (const owner of owners)
        if (!logins.has(owner.toLowerCase()))
          logins.set(owner.toLowerCase(), { owner, login });
    return {
      owners: [...logins.values()].map((entry) => entry.owner),
      loginOf: (owner) => logins.get(owner.toLowerCase())?.login ?? null,
    };
  }
}
