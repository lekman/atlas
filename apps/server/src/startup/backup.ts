/** The backup watcher, when a backup status file is configured. */
import { BackupWatcher } from "../backup-watcher";
import type { Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";

/** Builds the backup watcher from the configuration. */
export class BackupStartup {
  /** The watcher on `backupStatusFile`, or undefined when none is set. */
  static create(
    configuration: Pick<Configuration, "backupStatusFile">,
    database: AtlasDatabase,
  ): BackupWatcher | undefined {
    const statusFile = configuration.backupStatusFile;
    return statusFile ? new BackupWatcher({ database, statusFile }) : undefined;
  }
}
