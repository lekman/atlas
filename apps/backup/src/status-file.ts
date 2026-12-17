import { mkdir, rename } from "node:fs/promises";
import { dirname } from "node:path";

import type { BackupStatus } from "./types";

/** The backup's last results, which the Atlas server shows in its health. */
export class StatusFile {
  constructor(private readonly path: string) {}

  /** The last status, or an empty one when there is none or it cannot be read. */
  async read(): Promise<BackupStatus> {
    try {
      const status = (await Bun.file(this.path).json()) as BackupStatus;
      return { ...status, failures: [] };
    } catch {
      return { failures: [] };
    }
  }

  /** Replaces the status in one step, so a reader never sees half of it. */
  async write(status: BackupStatus): Promise<void> {
    await mkdir(dirname(this.path), { recursive: true });
    const unfinished = `${this.path}.unfinished`;
    await Bun.write(unfinished, JSON.stringify(status, null, 2));
    await rename(unfinished, this.path);
  }
}
