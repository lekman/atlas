import { Database } from "bun:sqlite";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

/** Longer than a run takes, so a run started by hand waits for the hourly one. */
const WAIT_MILLISECONDS = 10 * 60_000;

/** Lets one run at a time work in the backup folder. */
export class RunLock {
  /**
   * Does the work while holding the lock, and waits for another run first.
   * The lock is an open transaction on an empty SQLite file, so the system
   * lets go of it when a run is killed and nothing is left to clean up.
   */
  static async hold<T>(
    path: string,
    work: () => Promise<T>,
    wait = WAIT_MILLISECONDS,
  ): Promise<T> {
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    const file = new Database(path, { create: true });
    try {
      file.run(`PRAGMA busy_timeout = ${wait}`);
      file.run("BEGIN EXCLUSIVE");
      return await work();
    } finally {
      file.close();
    }
  }
}
