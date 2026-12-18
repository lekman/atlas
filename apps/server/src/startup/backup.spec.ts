import { describe, expect, test } from "bun:test";

import { BackupWatcher } from "../backup-watcher";
import { openDatabase } from "../database";
import { BackupStartup } from "./backup";

describe("BackupStartup", () => {
  test("builds no watcher without a status file", () => {
    expect(BackupStartup.create({}, openDatabase(":memory:"))).toBeUndefined();
  });

  test("builds a watcher on the status file", () => {
    const watcher = BackupStartup.create(
      { backupStatusFile: "/var/backup/status.json" },
      openDatabase(":memory:"),
    );
    expect(watcher).toBeInstanceOf(BackupWatcher);
  });
});
