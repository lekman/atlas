#!/usr/bin/env bun
import { readFileSync } from "node:fs";

import { readConfiguration } from "../configuration";
import { openDatabase, type AtlasDatabase } from "../database";
import { BackfillImport } from "./backfill-import";
import { BackfillStore } from "./backfill-store";

/** What the command uses, so a test can give it an in-memory database and a file of its own. */
export interface BackfillCommandOptions {
  open: () => AtlasDatabase;
  read: (path: string) => string;
  log: (line: string) => void;
}

/**
 * `bun run --cwd apps/server backfill:import <file.jsonl>`: replaces the
 * estimated history in the server's database with the file's good lines,
 * in one transaction. It prints counts only, never a line.
 */
export class BackfillCommand {
  /** Runs the import for the arguments and returns the exit code. */
  static run(
    args: readonly string[],
    {
      open = () => openDatabase(readConfiguration().databasePath),
      read = (path) => readFileSync(path, "utf8"),
      log = console.log,
    }: Partial<BackfillCommandOptions> = {},
  ): number {
    const path = args[0];
    if (!path || args.length > 1) {
      log("usage: backfill:import <file.jsonl>");
      return 2;
    }
    let text: string;
    try {
      text = read(path);
    } catch {
      log("backfill: the file cannot be read; nothing changed");
      return 1;
    }
    const { rows, skipped } = BackfillImport.parse(text);
    const database = open();
    try {
      BackfillStore.replace(database, rows);
      log(
        `backfill: ${rows.length} rows imported, ${skipped} lines skipped, ${BackfillStore.count(database)} rows stored`,
      );
      return 0;
    } finally {
      database.$client.close();
    }
  }
}

if (import.meta.main) process.exit(BackfillCommand.run(process.argv.slice(2)));
