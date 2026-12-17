import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { OffsiteCopy } from "./offsite-copy";
import { RestoreTest } from "./restore-test";
import { RunLock } from "./run-lock";
import { Snapshots } from "./snapshot";
import { StatusFile } from "./status-file";
import { TasksCopy } from "./tasks-copy";
import type { BackupSettings, BackupStatus, Commands } from "./types";

const WEEK = 7 * 86_400_000;

/** One run of the backup: a snapshot, the day's off-site copy, the week's restore test, then the cleanup. */
export class BackupRun {
  readonly #snapshots: Snapshots;
  readonly #offsite: OffsiteCopy | undefined;
  readonly #restoreTest: RestoreTest;
  readonly #statusFile: StatusFile;

  constructor(
    private readonly settings: BackupSettings,
    commands: Commands,
  ) {
    const { docker, age, offsite, folder } = settings;
    this.#snapshots = new Snapshots(settings, new TasksCopy(commands, docker));
    this.#offsite = offsite && new OffsiteCopy(commands, age, offsite);
    this.#restoreTest = new RestoreTest(commands, docker);
    this.#statusFile = new StatusFile(join(folder, "status.json"));
  }

  /** Runs each step and records it, one run at a time. A failed step never stops a later one that does not need it. */
  run(now: Date, testRestore = false): Promise<BackupStatus> {
    const lock = join(this.settings.folder, "run.lock");
    return RunLock.hold(lock, () => this.#steps(now, testRestore));
  }

  async #steps(now: Date, testRestore: boolean): Promise<BackupStatus> {
    const day = now.toISOString().slice(0, 10);
    const status = await this.#statusFile.read();
    status.ranAt = now.toISOString();
    status.offsite = this.#offsite !== undefined;
    const step = async (name: string, work: () => Promise<void>) => {
      try {
        await work();
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        status.failures.push(`${name}: ${reason}`);
      }
    };
    let snapshot: string | undefined;
    await step("snapshot", async () => {
      snapshot = await this.#snapshots.take(now);
      status.snapshotAt = now.toISOString();
    });
    await step("off-site copy", async () => {
      if (!this.#offsite || status.offsiteAt?.startsWith(day)) return;
      if (snapshot && !(await this.#offsite.has(day)))
        await this.#offsite.put(snapshot, day);
      // The upload takes a while, so a later run is usually the one that sees it done.
      if (await this.#offsite.sent(day)) status.offsiteAt = now.toISOString();
    });
    await step("restore test", async () => {
      const last = Date.parse(status.restoreTestedAt ?? "");
      if (!testRestore && now.getTime() - last < WEEK) return;
      // Without a time, health shows the failure and every run tries again.
      status.restoreTestedAt = undefined;
      await this.#testRestore(snapshot);
      status.restoreTestedAt = now.toISOString();
    });
    // Old copies go only after a new one is in place, on each side.
    await step("cleanup", async () => {
      if (snapshot) await this.#snapshots.prune(now);
      if (await this.#offsite?.has(day)) await this.#offsite?.prune(now);
    });
    await this.#statusFile.write(status);
    return status;
  }

  /** Tests the copy that would be used after losing this machine: the off-site one, when there is one. */
  async #testRestore(snapshot: string | undefined): Promise<void> {
    const { tasks } = this.settings;
    if (!this.#offsite) {
      if (!snapshot) throw new Error("there is no copy to test");
      return this.#restoreTest.run(snapshot, tasks);
    }
    const folder = await mkdtemp(join(tmpdir(), "atlas-restore-"));
    try {
      await this.#offsite.openNewest(folder);
      await this.#restoreTest.run(folder, tasks);
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }
}
