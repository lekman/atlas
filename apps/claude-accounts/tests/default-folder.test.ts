/**
 * `status` for the default folder, `~/.claude`, against a throwaway home
 * and the fake `claude` (see fake-claude.ts). Its sign-in and usage are in
 * `~/.claude.json` in the home folder, and `claude` runs for it without
 * `CLAUDE_CONFIG_DIR`, as Claude Code does.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MAIN = join(import.meta.dir, "..", "src", "main.ts");
const FAKE = join(import.meta.dir, "fake-claude.ts");

let root: string;
let home: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "claude-accounts-default-"));
  home = join(root, "home");
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(
    join(bin, "claude"),
    `#!/bin/sh\nexec "${process.execPath}" "${FAKE}" "$@"\n`,
    { mode: 0o755 },
  );
  mkdirSync(join(home, ".claude"), { recursive: true });
  writeFileSync(
    join(home, ".claude", ".fake-login"),
    JSON.stringify({ email: "you@example.com" }),
  );
  writeFileSync(
    join(home, ".claude.json"),
    JSON.stringify({
      oauthAccount: { accountUuid: "default-account" },
      cachedUsageUtilization: {
        fetchedAtMs: Date.now() - 60_000,
        accountUuid: "default-account",
        utilization: {
          limits: [
            {
              kind: "weekly_all",
              percent: 44,
              resets_at: new Date(Date.now() + 86_400_000).toISOString(),
            },
          ],
        },
      },
    }),
  );
  mkdirSync(join(home, ".config", "atlas"), { recursive: true });
  writeFileSync(
    join(home, ".config", "atlas", "claude-accounts.json"),
    JSON.stringify({ accounts: [{ name: "default", directory: "~/.claude" }] }),
  );
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("status for the default folder", () => {
  test("calls ~/.claude signed in and shows its usage from ~/.claude.json", () => {
    const result = Bun.spawnSync([process.execPath, MAIN, "status", "--json"], {
      cwd: root,
      env: {
        HOME: home,
        PATH: `${join(root, "bin")}:/usr/bin:/bin`,
        CLAUDE_CONFIG_DIR: join(root, "not-this-one"),
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(result.exitCode).toBe(0);
    const [account] = JSON.parse(result.stdout.toString()).accounts;
    expect(account.name).toBe("default");
    expect(account.loggedIn).toBe(true);
    expect(account.problem).toBeNull();
    expect(account.usage.weekly.percent).toBe(44);
  });
});
