import { describe, expect, test } from "bun:test";

import { parseAccountsFile } from "./configuration-accounts";

describe("the accounts file", () => {
  test("reads accounts, the mode and the launcher, with the mode off by default", () => {
    const read = parseAccountsFile(
      JSON.stringify({
        accounts: [
          { name: "ultra-a", directory: "~/.claude-ultra-a" },
          { name: "ultra-b", directory: "/accounts/ultra-b" },
        ],
        launcher: ["/usr/local/bin/claude-switch"],
      }),
      "/Users/example",
    );
    expect(read).toEqual({
      settings: {
        mode: "off",
        maxAgeMinutes: 30,
        accounts: [
          { name: "ultra-a", directory: "/Users/example/.claude-ultra-a" },
          { name: "ultra-b", directory: "/accounts/ultra-b" },
        ],
      },
      launcher: ["/usr/local/bin/claude-switch"],
    });
  });

  test("refuses a duplicate or unsafe account name, or an unknown field", () => {
    const file = (body: object) => () =>
      parseAccountsFile(JSON.stringify(body), "/Users/example");
    expect(
      file({
        accounts: [
          { name: "ultra-a", directory: "/a" },
          { name: "ultra-a", directory: "/b" },
        ],
      }),
    ).toThrow("names an account twice");
    expect(file({ accounts: [{ name: "Ultra A", directory: "/a" }] })).toThrow(
      "does not match its shape",
    );
    expect(
      file({ accounts: [{ name: "ultra-a", directory: "/a" }], mode: "on" }),
    ).toThrow("does not match its shape");
  });

  test("refuses text that is not JSON", () => {
    expect(() => parseAccountsFile("{", "/Users/example")).toThrow(
      "ATLAS_CLAUDE_ACCOUNTS_FILE is not JSON",
    );
  });
});
