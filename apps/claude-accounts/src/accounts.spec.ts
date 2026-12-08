import { describe, expect, test } from "bun:test";

import {
  copyMcpServers,
  mergeAccount,
  readAccountsFile,
  serialiseAccountsFile,
} from "./accounts";

const home = "/Users/example";

describe("the accounts file", () => {
  test("a new file has the account and the switch off", () => {
    const body = mergeAccount(
      null,
      { name: "ultra-a", directory: "~/.claude-ultra-a" },
      home,
    );
    expect(body).toEqual({
      accounts: [{ name: "ultra-a", directory: "~/.claude-ultra-a" }],
      switch: "off",
    });
    const read = readAccountsFile(serialiseAccountsFile(body), home);
    expect(read.configuration.settings.mode).toBe("off");
    expect(read.configuration.settings.accounts[0]?.directory).toBe(
      `${home}/.claude-ultra-a`,
    );
  });

  test("keeps other entries, the mode and the launcher, and updates a folder in place", () => {
    const existing = readAccountsFile(
      JSON.stringify({
        accounts: [
          { name: "ultra-a", directory: "~/.claude-ultra-a" },
          { name: "ultra-b", directory: "~/.claude-ultra-b" },
        ],
        switch: "dry",
        launcher: ["/usr/local/bin/claude-session-switch"],
        maxAgeMinutes: 20,
      }),
      home,
    ).body;
    const body = mergeAccount(
      existing,
      { name: "ultra-b", directory: "/accounts/ultra-b" },
      home,
    );
    expect(body).toEqual({
      accounts: [
        { name: "ultra-a", directory: "~/.claude-ultra-a" },
        { name: "ultra-b", directory: "/accounts/ultra-b" },
      ],
      switch: "dry",
      launcher: ["/usr/local/bin/claude-session-switch"],
      maxAgeMinutes: 20,
    });
    expect(existing.accounts[1]?.directory).toBe("~/.claude-ultra-b");
  });

  test("adding the same account twice changes nothing", () => {
    const once = mergeAccount(
      null,
      { name: "ultra-a", directory: "~/.claude-ultra-a" },
      home,
    );
    const twice = mergeAccount(
      once,
      { name: "ultra-a", directory: "~/.claude-ultra-a" },
      home,
    );
    expect(serialiseAccountsFile(twice)).toBe(serialiseAccountsFile(once));
  });

  test("refuses a folder another account uses, written either way", () => {
    const existing = mergeAccount(
      null,
      { name: "ultra-a", directory: "~/.claude-ultra-a" },
      home,
    );
    expect(() =>
      mergeAccount(
        existing,
        { name: "ultra-b", directory: `${home}/.claude-ultra-a` },
        home,
      ),
    ).toThrow("ultra-a already uses");
  });

  test("refuses what the server would refuse", () => {
    expect(() =>
      mergeAccount(null, { name: "Ultra A", directory: "/a" }, home),
    ).toThrow();
    expect(() =>
      readAccountsFile(JSON.stringify({ accounts: [] }), home),
    ).toThrow();
  });
});

describe("MCP servers", () => {
  test("copies the user-scope servers and keeps the login", () => {
    const { file, copied } = copyMcpServers(
      {
        oauthAccount: { accountUuid: "a" },
        mcpServers: { own: { command: "own" }, shared: { command: "old" } },
      },
      { shared: { command: "new" }, more: { command: "more" } },
    );
    expect(copied).toBe(2);
    expect(file).toEqual({
      oauthAccount: { accountUuid: "a" },
      mcpServers: {
        own: { command: "own" },
        shared: { command: "new" },
        more: { command: "more" },
      },
    });
  });

  test("copies nothing when the home file has no servers", () => {
    const folder = { oauthAccount: { accountUuid: "a" } };
    expect(copyMcpServers(folder, undefined)).toEqual({
      file: folder,
      copied: 0,
    });
  });
});
