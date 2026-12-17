#!/usr/bin/env bun
/**
 * Backs up the Atlas database and the task database once, for launchd to
 * start every hour. Prints one line for each run and exits with 1 when a
 * step failed. `--test-restore` runs the weekly restore test now.
 */
import { homedir } from "node:os";

import { BackupRun } from "./backup-run";
import { ProcessCommands } from "./commands";
import { SettingsReader } from "./settings";

process.umask(0o077);
const settings = SettingsReader.read(process.env, homedir());
const run = new BackupRun(settings, new ProcessCommands());
const status = await run.run(
  new Date(),
  process.argv.includes("--test-restore"),
);
console.log(JSON.stringify(status));
if (status.failures.length > 0) process.exit(1);
