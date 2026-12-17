import { join } from "node:path";

import { CommandLine } from "./command-line";
import type { BackupSettings, Offsite } from "./types";

/** Reads the backup's settings from the environment. */
export class SettingsReader {
  static read(
    environment: Record<string, string | undefined>,
    home: string,
  ): BackupSettings {
    const container = environment.ATLAS_BACKUP_TASKS_CONTAINER;
    const offsite = SettingsReader.#offsite(environment);
    return {
      atlasDatabase:
        environment.ATLAS_DATABASE ??
        join(home, "Library", "Application Support", "Atlas", "atlas.db"),
      folder: environment.ATLAS_BACKUP_DIR ?? join(home, "Backups", "atlas"),
      docker: environment.ATLAS_BACKUP_DOCKER ?? "docker",
      age: environment.ATLAS_BACKUP_AGE ?? "age",
      ...(container
        ? {
            tasks: {
              container,
              database: environment.ATLAS_BACKUP_TASKS_DATABASE ?? "dashboard",
              user: environment.ATLAS_BACKUP_TASKS_USER ?? "dashboard",
            },
          }
        : {}),
      ...(offsite ? { offsite } : {}),
    };
  }

  /** The copy outside this machine. All three settings, or none: half of them would fail in silence. */
  static #offsite(
    environment: Record<string, string | undefined>,
  ): Offsite | undefined {
    const folder = environment.ATLAS_BACKUP_OFFSITE_DIR;
    const recipient = environment.ATLAS_BACKUP_RECIPIENT;
    const identity = environment.ATLAS_BACKUP_IDENTITY_COMMAND;
    if (!folder && !recipient && !identity) return undefined;
    if (!folder || !recipient || !identity)
      throw new Error(
        "the off-site copy needs ATLAS_BACKUP_OFFSITE_DIR, ATLAS_BACKUP_RECIPIENT and ATLAS_BACKUP_IDENTITY_COMMAND",
      );
    if (!/^age1[0-9a-z]+$/.test(recipient))
      throw new Error("ATLAS_BACKUP_RECIPIENT must be an age public key");
    return { folder, recipient, identityCommand: CommandLine.split(identity) };
  }
}
