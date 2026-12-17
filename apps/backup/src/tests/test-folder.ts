import { Database } from "bun:sqlite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { BackupSettings } from "../types";

/** A temporary folder for a spec, with a small Atlas database in WAL mode that stays open. */
export class TestFolder {
  readonly path = mkdtempSync(join(tmpdir(), "atlas-backup-spec-"));
  readonly atlas = join(this.path, "live.db");
  readonly live = new Database(this.atlas, { create: true });

  constructor() {
    this.live.run("PRAGMA journal_mode = WAL");
    this.live.run("CREATE TABLE agent (id TEXT)");
    this.live.run("INSERT INTO agent VALUES ('one'), ('two')");
  }

  /** Settings with every part on. */
  settings(): BackupSettings {
    return {
      atlasDatabase: this.atlas,
      folder: join(this.path, "backups"),
      docker: "docker",
      age: "age",
      tasks: { container: "tasks-db", database: "tasks", user: "tasks" },
      offsite: {
        folder: join(this.path, "offsite"),
        recipient: "age1example",
        identityCommand: ["print-identity"],
      },
    };
  }
}
