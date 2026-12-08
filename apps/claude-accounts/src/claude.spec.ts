import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { fakeClaudeOnPath } from "../tests/fake-claude-path";
import { authStatus, folderFile, identityOf, interactive } from "./claude";
import { Stop } from "./stop";

let root: string;
let folder: string;
let restore: () => void;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "claude-accounts-claude-"));
  folder = join(root, ".claude-ultra-a");
  mkdirSync(folder);
  restore = fakeClaudeOnPath(root);
});

afterEach(() => {
  restore();
  delete process.env.FAKE_CLAUDE_LOGIN_EXIT;
  rmSync(root, { recursive: true, force: true });
});

const signIn = (email: string) =>
  interactive(folder, ["auth", "login", "--claudeai", "--email", email]);

describe("authStatus", () => {
  test("reads a folder that is logged out, then logged in", () => {
    expect(authStatus(folder)).toEqual({ loggedIn: false, email: null });
    expect(signIn("you@example.com")).toBe(0);
    expect(authStatus(folder)).toEqual({
      loggedIn: true,
      email: "you@example.com",
    });
  });

  test("stops when claude is not on PATH", () => {
    process.env.PATH = join(root, "empty");
    expect(() => authStatus(folder)).toThrow(Stop);
    expect(() => authStatus(folder)).toThrow("claude is not on PATH");
  });
});

describe("interactive", () => {
  test("gives the command's exit code", () => {
    process.env.FAKE_CLAUDE_LOGIN_EXIT = "3";
    expect(signIn("you@example.com")).toBe(3);
  });
});

describe("folderFile", () => {
  test("gives the text of a folder's .claude.json, or null when there is none", () => {
    expect(folderFile(folder)).toBeNull();
    writeFileSync(join(folder, ".claude.json"), "{}");
    expect(folderFile(folder)).toBe("{}");
  });

  test("warns on a file that is there but cannot be read, and gives null", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      mkdirSync(join(folder, ".claude.json"));
      expect(folderFile(folder)).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain(
        "account id and address are not known",
      );
    } finally {
      warn.mockRestore();
    }
  });
});

describe("identityOf", () => {
  test("gives nulls for a missing folder without running claude", () => {
    process.env.PATH = join(root, "empty");
    expect(identityOf("ultra-b", join(root, "missing"))).toEqual({
      name: "ultra-b",
      email: null,
      accountId: null,
    });
  });

  test("gives the address and account id of a signed-in folder", () => {
    expect(identityOf("ultra-a", folder).email).toBeNull();
    signIn("you@example.com");
    expect(identityOf("ultra-a", folder)).toEqual({
      name: "ultra-a",
      email: "you@example.com",
      accountId: "account-you@example.com",
    });
  });
});
