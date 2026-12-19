import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";

import { AtlasCopy } from "./atlas-copy";
import { Retention } from "./retention";
import type { TasksCopy } from "./tasks-copy";
import { type BackupSettings, FILES, type Manifest } from "./types";

const UNFINISHED = ".unfinished";

/** The copies kept on this machine, one folder each. */
export class Snapshots {
  readonly #folder: string;

  constructor(
    private readonly settings: BackupSettings,
    private readonly tasksCopy: TasksCopy,
  ) {
    this.#folder = join(settings.folder, "snapshots");
  }

  /** Takes a snapshot and returns its folder. It gets its final name only when every part is good. */
  async take(now: Date): Promise<string> {
    await this.#removeAbandoned();
    const folder = join(this.#folder, Retention.name(now));
    const unfinished = `${folder}${UNFINISHED}`;
    await mkdir(unfinished, { recursive: true, mode: 0o700 });
    try {
      const manifest = await this.#fill(unfinished, now);
      await Bun.write(
        join(unfinished, FILES.manifest),
        JSON.stringify(manifest, null, 2),
      );
      await rename(unfinished, folder);
      return folder;
    } catch (error) {
      await rm(unfinished, { recursive: true, force: true });
      throw error;
    }
  }

  /** Deletes what a killed run left half done. Only one run works here at a time, so none is in use. */
  async #removeAbandoned(): Promise<void> {
    await mkdir(this.#folder, { recursive: true, mode: 0o700 });
    for (const name of await readdir(this.#folder))
      if (name.endsWith(UNFINISHED))
        await rm(join(this.#folder, name), { recursive: true });
  }

  async #fill(folder: string, now: Date): Promise<Manifest> {
    const atlas = join(folder, FILES.atlas);
    AtlasCopy.take(this.settings.atlasDatabase, atlas);
    const manifest: Manifest = {
      takenAt: now.toISOString(),
      atlas: AtlasCopy.check(atlas),
    };
    const { tasks } = this.settings;
    if (!tasks) return manifest;
    await this.tasksCopy.take(tasks, join(folder, FILES.tasks));
    return { ...manifest, tasks: await this.tasksCopy.count(tasks) };
  }

  /** Deletes the snapshots that are past their time. */
  async prune(now: Date): Promise<void> {
    const names = await readdir(this.#folder);
    for (const name of Retention.expiredSnapshots(names, now))
      await rm(join(this.#folder, name), { recursive: true });
  }
}
