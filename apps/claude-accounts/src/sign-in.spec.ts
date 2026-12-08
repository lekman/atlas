import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { fakeClaudeOnPath } from "../tests/fake-claude-path";
import { authStatus } from "./claude";
import { signIn } from "./sign-in";
import { Stop } from "./stop";

let root: string;
let restore: () => void;

const folderOf = (name: string) => {
  const folder = join(root, `.claude-${name}`);
  mkdirSync(folder, { recursive: true });
  return folder;
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "claude-accounts-sign-in-"));
  restore = fakeClaudeOnPath(root);
});

afterEach(() => {
  restore();
  delete process.env.FAKE_CLAUDE_LOGIN_EMAIL;
  delete process.env.FAKE_CLAUDE_LOGIN_EXIT;
  delete process.env.FAKE_CLAUDE_LOGOUT_EXIT;
  rmSync(root, { recursive: true, force: true });
});

describe("signIn", () => {
  test("signs a new folder in, then only checks it the second time", () => {
    const folder = folderOf("ultra-a");
    expect(signIn("ultra-a", folder, "you@example.com", [], false)).toBe(
      "logged in as you@example.com",
    );
    expect(signIn("ultra-a", folder, "YOU@example.com", [], false)).toBe(
      "already logged in as you@example.com",
    );
  });

  test("stops when the login does not finish", () => {
    process.env.FAKE_CLAUDE_LOGIN_EXIT = "1";
    expect(() =>
      signIn("ultra-a", folderOf("ultra-a"), "you@example.com", [], false),
    ).toThrow("did not finish");
  });

  test("undoes a login that lands on another address than asked", () => {
    const folder = folderOf("ultra-a");
    process.env.FAKE_CLAUDE_LOGIN_EMAIL = "other@example.com";
    expect(() =>
      signIn("ultra-a", folder, "you@example.com", [], false),
    ).toThrow("The login was undone.");
    expect(authStatus(folder)?.loggedIn).toBe(false);
  });

  test("says so when the logout that undoes a login fails", () => {
    const folder = folderOf("ultra-a");
    process.env.FAKE_CLAUDE_LOGIN_EMAIL = "other@example.com";
    process.env.FAKE_CLAUDE_LOGOUT_EXIT = "1";
    expect(() =>
      signIn("ultra-a", folder, "you@example.com", [], false),
    ).toThrow("The logout failed, so the folder is still signed in.");
    expect(authStatus(folder)?.loggedIn).toBe(true);
  });

  test("undoes a login that lands on another folder's account", () => {
    const first = folderOf("ultra-a");
    signIn("ultra-a", first, "you@example.com", [], false);
    const second = folderOf("ultra-b");
    const others = [
      { name: "ultra-a", directory: first },
      { name: "ultra-b", directory: second },
    ];
    expect(() =>
      signIn("ultra-b", second, "you@example.com", others, false),
    ).toThrow(Stop);
    expect(authStatus(second)?.loggedIn).toBe(false);
  });

  test("refuses a folder signed in as another address unless forced", () => {
    const folder = folderOf("ultra-a");
    signIn("ultra-a", folder, "you@example.com", [], false);
    expect(() =>
      signIn("ultra-a", folder, "new@example.com", [], false),
    ).toThrow("is signed in as another address");
    expect(signIn("ultra-a", folder, "new@example.com", [], true)).toBe(
      "logged in as new@example.com",
    );
  });
});
