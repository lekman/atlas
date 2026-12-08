import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readSessions } from "./configuration-sessions";

describe("the sessions configuration", () => {
  test("is off without a folder", () => {
    expect(readSessions({})).toBeUndefined();
  });

  test("polls every 5 seconds and forgets after 24 hours unless set", () => {
    expect(readSessions({ ATLAS_SESSIONS_DIR: "/tmp/sessions" })).toEqual({
      directory: "/tmp/sessions",
      pollSeconds: 5,
      forgetHours: 24,
    });
    expect(
      readSessions({
        ATLAS_SESSIONS_DIR: "/tmp/sessions",
        ATLAS_SESSIONS_POLL_SECONDS: "2",
        ATLAS_SESSIONS_FORGET_HOURS: "0.5",
      }),
    ).toEqual({ directory: "/tmp/sessions", pollSeconds: 2, forgetHours: 0.5 });
  });

  test("refuses a poll or a window that makes no sense", () => {
    expect(() =>
      readSessions({
        ATLAS_SESSIONS_DIR: "/tmp/sessions",
        ATLAS_SESSIONS_POLL_SECONDS: "0",
      }),
    ).toThrow();
    expect(() =>
      readSessions({
        ATLAS_SESSIONS_DIR: "/tmp/sessions",
        ATLAS_SESSIONS_FORGET_HOURS: "never",
      }),
    ).toThrow();
    expect(() =>
      readSessions({
        ATLAS_SESSIONS_DIR: "/tmp/sessions",
        ATLAS_SESSIONS_POLL_SECONDS: "2592000",
      }),
    ).toThrow("ATLAS_SESSIONS_POLL_SECONDS must be at most 2147483");
  });

  test("turns the session reader on with one folder per account", () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-accounts-file-"));
    const path = join(folder, "accounts.json");
    writeFileSync(
      path,
      JSON.stringify({
        accounts: [{ name: "ultra-a", directory: "/accounts/ultra-a" }],
        switch: "dry",
      }),
    );
    const sessions = readSessions({
      ATLAS_SESSIONS_DIR: "/tmp/sessions",
      ATLAS_CLAUDE_ACCOUNTS_FILE: path,
    });
    expect(sessions?.directory).toBeUndefined();
    expect(sessions?.accounts?.settings.mode).toBe("dry");
    expect(sessions?.accounts?.settings.accounts[0]?.name).toBe("ultra-a");
  });
});
