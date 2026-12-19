// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { fakeClaudeOnPath } from "../tests/fake-claude-path";
import { add } from "./register";
import { doctor, status } from "./report";

let home: string;
let accountsPath: string;
let restore: () => void;
let log: ReturnType<typeof spyOn<Console, "log">>;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "claude-accounts-report-"));
  accountsPath = join(home, "accounts.json");
  mkdirSync(join(home, ".claude"));
  restore = fakeClaudeOnPath(home);
  log = spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
  log.mockRestore();
  restore();
  rmSync(home, { recursive: true, force: true });
});

const printed = () => log.mock.calls.map((call) => String(call[0]));

const writeAccounts = (...names: string[]) =>
  writeFileSync(
    accountsPath,
    JSON.stringify({
      accounts: names.map((name) => ({
        name,
        directory: `~/.claude-${name}`,
      })),
      switch: "off",
    }),
  );

describe("status", () => {
  test("stops when there is no accounts file", () => {
    expect(() => status(false, accountsPath, home)).toThrow(
      "Run claude-accounts add first",
    );
  });

  test("gives 0 for a signed-in account and reports it as JSON", () => {
    add("ultra-a", "you@example.com", undefined, accountsPath, home);
    log.mockClear();
    expect(status(true, accountsPath, home)).toBe(0);
    const report = JSON.parse(printed()[0]!);
    expect(report.accounts[0]).toMatchObject({
      name: "ultra-a",
      loggedIn: true,
      email: "you@example.com",
      liveSessions: 0,
    });
  });

  test("gives 1 and says what to do when a folder is missing", () => {
    writeAccounts("ultra-a");
    expect(status(false, accountsPath, home)).toBe(1);
    expect(printed().some((line) => line.startsWith("Needs you:"))).toBe(true);
  });
});

describe("doctor", () => {
  test("passes a finished setup", () => {
    add("ultra-a", "you@example.com", undefined, accountsPath, home);
    log.mockClear();
    expect(doctor(accountsPath, home)).toBe(0);
    expect(printed().every((line) => line.startsWith("ok"))).toBe(true);
  });

  test("fails a missing folder and a logged-out folder", () => {
    writeAccounts("ultra-a", "ultra-b");
    mkdirSync(join(home, ".claude-ultra-b"));
    expect(doctor(accountsPath, home)).toBe(1);
    expect(printed()).toContain(
      `FAIL ultra-a: the folder ${join(home, ".claude-ultra-a")} is missing`,
    );
    expect(printed()).toContain(
      "FAIL ultra-b: NOT logged in; run claude-accounts login ultra-b",
    );
  });
});
