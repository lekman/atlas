import { expect, test } from "bun:test";

import { Jira } from "./jira";

const credential = {
  site: "https://halcyon.atlassian.net",
  email: "robin@halcyon.example",
  token: "t",
};

test("signs in at the site and names the account", async () => {
  let asked = "";
  const account = await new Jira().check(credential, async (url) => {
    asked = url;
    return Response.json({ displayName: "Robin" });
  });
  expect(account).toBe("Robin");
  expect(asked).toBe("https://halcyon.atlassian.net/rest/api/3/myself");
});

test("the token is never sent to a site that is not Atlassian's", async () => {
  let sent = 0;
  const send = async () => {
    sent += 1;
    return Response.json({});
  };
  for (const site of [
    "http://halcyon.atlassian.net",
    "https://halcyon.example",
    "https://halcyon.atlassian.net.example",
    "https://a@b.atlassian.net",
  ])
    expect(
      await new Jira().check({ ...credential, site }, send).catch(String),
    ).toContain("the site must be");
  expect(sent).toBe(0);
  expect(new Jira().check(credential, send)).rejects.toThrow("no account");
});

test("Settings asks for nothing, and names the 1Password item instead", () => {
  const jira = new Jira();
  expect(jira.fields).toEqual([]);
  expect(jira.keptIn).toBe(
    `1Password, vault Agents, item "Atlassian", field api_key; the site and email in ~/Library/Application Support/Atlas/jira-account.json`,
  );
});
