import { join } from "node:path";

import { AtlasCopy } from "./atlas-copy";
import { RowCheck } from "./row-check";
import { TasksCopy } from "./tasks-copy";
import {
  FILES,
  type Commands,
  type Manifest,
  type TasksDatabase,
} from "./types";

const READY_TRIES = 60;

/** Restores a copy and compares it with its manifest. The live databases are only read for the image name. */
export class RestoreTest {
  readonly #tasksCopy: TasksCopy;

  constructor(
    private readonly commands: Commands,
    private readonly docker: string,
    private readonly wait: (milliseconds: number) => Promise<void> = Bun.sleep,
  ) {
    this.#tasksCopy = new TasksCopy(commands, docker);
  }

  /** Tests the copy in a folder. Throws when any part does not restore whole. */
  async run(folder: string, source?: TasksDatabase): Promise<void> {
    const manifest = (await Bun.file(
      join(folder, FILES.manifest),
    ).json()) as Manifest;
    RowCheck.compare(
      "Atlas database",
      manifest.atlas,
      AtlasCopy.check(join(folder, FILES.atlas)),
    );
    if (source && !manifest.tasks)
      throw new Error("the copy has no task database");
    if (source && manifest.tasks)
      RowCheck.compare(
        "task database",
        manifest.tasks,
        await this.#restoreTasks(join(folder, FILES.tasks), source),
      );
  }

  /** Restores the dump in a new container with no network, counts its rows, and removes the container. */
  async #restoreTasks(dump: string, source: TasksDatabase) {
    const image = await this.#tasksCopy.image(source);
    const container = `atlas-restore-test-${crypto.randomUUID().slice(0, 8)}`;
    const { user, database } = source;
    const inside = [this.docker, "exec", "-i", container];
    try {
      await this.commands.run([
        ...[this.docker, "run", "-d", "--name", container],
        ...["--network", "none", "-e", "POSTGRES_HOST_AUTH_METHOD=trust"],
        ...["-e", `POSTGRES_USER=${user}`, "-e", `POSTGRES_DB=${database}`],
        image,
      ]);
      await this.#ready([...inside, "pg_isready", "-h", "127.0.0.1"]);
      await this.commands.run(
        [
          ...[...inside, "pg_restore", "-U", user, "-d", database],
          ...["--no-owner", "--no-privileges", "--exit-on-error"],
        ],
        { input: { file: dump } },
      );
      return await this.#tasksCopy.count({ ...source, container });
    } finally {
      await this.commands.run([this.docker, "rm", "-f", "-v", container]);
    }
  }

  /** Waits for Postgres over TCP, which it opens only after its first-start setup is done. */
  async #ready(command: string[]): Promise<void> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        await this.commands.run(command);
        return;
      } catch (error) {
        if (attempt >= READY_TRIES) throw error;
        await this.wait(1000);
      }
    }
  }
}
