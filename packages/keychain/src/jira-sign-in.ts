import { homedir } from "node:os";

import { z } from "zod/v4";

import { OnePassword, type OnePasswordItem } from "./one-password";

/** The account file, as a person reads it. */
const SHOWN = "~/Library/Application Support/Atlas/jira-account.json";

/** Where this Mac keeps Jira's site and the account's email, outside any repository. */
export const JIRA_ACCOUNT_FILE = SHOWN.replace("~", homedir());

/** Jira's API token, as the owner keeps it: the Atlassian item's api_key. */
export const JIRA_ITEM: OnePasswordItem = {
  vault: "Agents",
  item: "Atlassian",
  fields: { token: "api_key" },
};

const Account = z.object({
  site: z.string().trim().min(1),
  email: z.string().trim().min(1),
});

/** Reads the account file, or undefined when there is none or it is not JSON. */
export type AccountFile = () => Promise<unknown>;

/**
 * Jira's sign-in, from two places. 1Password holds only the token, so the
 * site and the account's email come from a file on this Mac. Neither is
 * written anywhere else.
 */
export class JiraSignIn {
  constructor(
    private readonly onePassword: Pick<OnePassword, "read"> = new OnePassword(),
    private readonly account: AccountFile = JiraSignIn.accountFile,
  ) {}

  /** Where the sign-in is kept, in words a person can follow. */
  static describe(): string {
    return `${OnePassword.describe(JIRA_ITEM)}; the site and email in ${SHOWN}`;
  }

  /**
   * The site, email and token, or undefined when either place lacks its
   * part. Throws when 1Password cannot be asked.
   */
  async read(): Promise<Record<string, string> | undefined> {
    const account = Account.safeParse(await this.account());
    if (!account.success) return undefined;
    const saved = await this.onePassword.read(JIRA_ITEM);
    if (!saved?.token) return undefined;
    return {
      site: account.data.site.replace(/\/+$/, ""),
      email: account.data.email,
      token: saved.token,
    };
  }

  /** The account file's JSON, or undefined. */
  static async accountFile(): Promise<unknown> {
    const file = Bun.file(JIRA_ACCOUNT_FILE);
    if (!(await file.exists())) return undefined;
    try {
      return JSON.parse(await file.text());
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: read() treats a broken file as no sign-in, and Settings says the sign-in is missing
    } catch {
      return undefined;
    }
  }
}
