import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readConfiguration } from "../configuration";
import { openDatabase } from "../database";
import { AgentStartup } from "./agents";

describe("AgentStartup", () => {
  test("wires nothing when no agent source is set", () => {
    const parts = AgentStartup.create(
      readConfiguration({}),
      openDatabase(":memory:"),
    );
    expect(parts).toEqual({});
  });

  test("wires the sessions and the idle watcher from a sessions folder", () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-sessions-"));
    const parts = AgentStartup.create(
      readConfiguration({ ATLAS_SESSIONS_DIR: folder }),
      openDatabase(":memory:"),
    );
    expect(parts.sessions).toBeDefined();
    expect(parts.idle).toBeDefined();
    expect(parts.accounts).toBeUndefined();
  });

  test("reads one folder per account from an accounts file", () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-accounts-"));
    const file = join(folder, "accounts.json");
    writeFileSync(
      file,
      JSON.stringify({
        accounts: [{ name: "work-a", directory: join(folder, "a") }],
        launcher: ["/bin/true"],
      }),
    );
    const parts = AgentStartup.create(
      readConfiguration({ ATLAS_CLAUDE_ACCOUNTS_FILE: file }),
      openDatabase(":memory:"),
    );
    expect(parts.accounts?.settings.accounts).toHaveLength(1);
    expect(parts.sessions).toBeDefined();
  });
});
