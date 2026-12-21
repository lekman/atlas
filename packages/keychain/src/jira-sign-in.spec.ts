import { describe, expect, it } from "bun:test";

import { JIRA_ITEM, JiraSignIn } from "./jira-sign-in";
import type { OnePasswordItem } from "./one-password";

/** A 1Password that answers with this token, and records what it was asked. */
const vault = (token: string | undefined) => {
  const asked: OnePasswordItem[] = [];
  return {
    asked,
    onePassword: {
      read: async (where: OnePasswordItem) => {
        asked.push(where);
        return token === undefined ? undefined : { token };
      },
    },
  };
};

const account = {
  site: "https://halcyon.atlassian.net/",
  email: "a@halcyon.test",
};

describe("JiraSignIn", () => {
  it("reads the token from the Atlassian item and the site and email from the account file", async () => {
    const { asked, onePassword } = vault("t0ken");
    const read = await new JiraSignIn(onePassword, async () => account).read();
    expect(read).toEqual({
      site: "https://halcyon.atlassian.net",
      email: "a@halcyon.test",
      token: "t0ken",
    });
    expect(asked).toEqual([JIRA_ITEM]);
    expect(JIRA_ITEM).toEqual({
      vault: "Agents",
      item: "Atlassian",
      fields: { token: "api_key" },
    });
  });

  it("has no sign-in without the account file, and then does not ask 1Password", async () => {
    const { asked, onePassword } = vault("t0ken");
    expect(
      await new JiraSignIn(onePassword, async () => undefined).read(),
    ).toBeUndefined();
    expect(
      await new JiraSignIn(onePassword, async () => ({ site: "x" })).read(),
    ).toBeUndefined();
    expect(asked).toEqual([]);
  });

  it("has no sign-in without the token", async () => {
    const { onePassword } = vault(undefined);
    expect(
      await new JiraSignIn(onePassword, async () => account).read(),
    ).toBeUndefined();
  });

  it("names both places for Settings", () => {
    expect(JiraSignIn.describe()).toBe(
      `1Password, vault Agents, item "Atlassian", field api_key; the site and email in ~/Library/Application Support/Atlas/jira-account.json`,
    );
  });

  it("reads no file that is not there", async () => {
    expect(typeof (await JiraSignIn.accountFile())).not.toBe("string");
  });
});
