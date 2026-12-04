import { describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { openDatabase } from "../database";
import { BackfillCommand } from "./backfill-command";
import { BackfillStore } from "./backfill-store";

// Invented rows for invented clients.
const file = [
  JSON.stringify({
    date: "2026-10-14",
    clientId: "kestrel",
    effort: "S",
    value: "low",
    estimated: true,
  }),
  "{broken",
  JSON.stringify({
    date: "2026-10-15",
    clientId: "halcyon",
    effort: null,
    value: "high",
    estimated: true,
  }),
].join("\n");

/** Runs the command on a database in a temporary folder, reopened after it closes, and keeps what it printed. */
function run(args: string[], text = file) {
  const path = join(mkdtempSync(join(tmpdir(), "atlas-backfill-")), "a.db");
  const lines: string[] = [];
  const code = BackfillCommand.run(args, {
    open: () => openDatabase(path),
    read: () => text,
    log: (line) => lines.push(line),
  });
  return { code, lines, database: openDatabase(path) };
}

describe("BackfillCommand", () => {
  test("replaces the stored rows and prints counts only", () => {
    const { code, lines, database } = run(["backfill.jsonl"]);
    expect(code).toBe(0);
    expect(lines).toEqual([
      "backfill: 2 rows imported, 1 lines skipped, 2 rows stored",
    ]);
    expect(BackfillStore.before(database, "2026-11-01")).toHaveLength(2);
    expect(lines.join("\n")).not.toContain("kestrel");
  });

  test("asks for exactly one file", () => {
    expect(run([]).code).toBe(2);
    expect(run(["a", "b"]).code).toBe(2);
  });

  test("changes nothing when the file cannot be read", () => {
    const lines: string[] = [];
    const code = BackfillCommand.run(["missing.jsonl"], {
      open: () => {
        throw new Error("must not open");
      },
      read: () => {
        throw new Error("ENOENT");
      },
      log: (line) => lines.push(line),
    });
    expect(code).toBe(1);
    expect(lines[0]).toContain("nothing changed");
  });
});
