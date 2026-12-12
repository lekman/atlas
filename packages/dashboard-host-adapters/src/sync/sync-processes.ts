import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ScriptExit, SyncProcesses } from "@atlas/dashboard-host";
import { Processes } from "../core/processes";

/** The Refresh sync's scripts, run as subprocess.run ran them, in a temporary folder of their own. */
export class BunSyncProcesses implements SyncProcesses {
  /**
   * @param environment the environment the scripts get; the process's own when left out
   * @param temporaryRoot where temporary folders are made; the system's when left out
   */
  constructor(
    private readonly environment?: Record<string, string | undefined>,
    private readonly temporaryRoot: string = tmpdir(),
  ) {}

  /** tempfile.mkdtemp(prefix=…). */
  makeTemporaryFolder(prefix: string): Promise<string> {
    return mkdtemp(join(this.temporaryRoot, prefix));
  }

  /** shutil.rmtree. */
  async removeFolder(path: string): Promise<void> {
    await rm(path, { recursive: true, force: true });
  }

  /** Runs the command in the folder; its output is kept only for stderr's words. */
  async run(
    command: readonly string[],
    folder: string,
    timeoutSeconds: number,
  ): Promise<ScriptExit> {
    const finished = await Processes.run(command, {
      timeoutSeconds,
      folder,
      ...(this.environment ? { environment: this.environment } : {}),
    });
    return {
      timedOut: finished.timedOut,
      exitCode: finished.exitCode,
      stderr: new TextDecoder().decode(finished.stderr),
    };
  }

  /** os.path.exists. */
  async exists(path: string): Promise<boolean> {
    return existsSync(path);
  }

  /** A file's text as UTF-8. */
  readText(path: string): Promise<string> {
    return Bun.file(path).text();
  }
}
