import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { basename, join } from "node:path";

import { Retention } from "./retention";
import { FILES, type Commands, type Offsite } from "./types";
import { UploadCheck } from "./upload-check";

const ENCRYPTED = ".age";

/** The encrypted copy outside this machine: one folder for each day, with one file for each part. */
export class OffsiteCopy {
  constructor(
    private readonly commands: Commands,
    private readonly age: string,
    private readonly offsite: Offsite,
  ) {}

  /** Whether the day's copy is there, with its manifest, which is written last. */
  async has(day: string): Promise<boolean> {
    const manifest = join(
      this.offsite.folder,
      day,
      `${FILES.manifest}${ENCRYPTED}`,
    );
    return Bun.file(manifest).exists();
  }

  /** Whether the day's files have left this machine. */
  async sent(day: string): Promise<boolean> {
    if (!(await this.has(day))) return false;
    const folder = join(this.offsite.folder, day);
    const files = (await readdir(folder)).filter((f) => f.endsWith(ENCRYPTED));
    return new UploadCheck(this.commands).sent(
      files.map((file) => join(folder, file)),
    );
  }

  /** Encrypts a snapshot into the day's folder. Nothing is written there unencrypted. */
  async put(snapshot: string, day: string): Promise<void> {
    const folder = join(this.offsite.folder, day);
    await mkdir(folder, { recursive: true });
    for (const file of [FILES.atlas, FILES.tasks, FILES.manifest]) {
      const source = join(snapshot, file);
      if (!(await Bun.file(source).exists())) continue;
      const target = join(folder, `${file}${ENCRYPTED}`);
      const unfinished = `${target}.unfinished`;
      await this.commands.run([
        ...[this.age, "--encrypt", "--recipient", this.offsite.recipient],
        ...["--output", unfinished, source],
      ]);
      if ((await stat(unfinished)).size === 0)
        throw new Error(`the encrypted ${file} is empty`);
      await rename(unfinished, target);
    }
  }

  /** Decrypts the newest day's files into a folder on this machine. Returns the day. */
  async openNewest(target: string): Promise<string> {
    const days = (await readdir(this.offsite.folder)).sort().reverse();
    for (const day of days) {
      if (!(await this.has(day))) continue;
      const identity = await this.commands.run(this.offsite.identityCommand);
      for (const file of await readdir(join(this.offsite.folder, day)))
        if (file.endsWith(ENCRYPTED))
          await this.commands.run(
            [
              ...[this.age, "--decrypt", "--identity", "-", "--output"],
              join(target, basename(file, ENCRYPTED)),
              join(this.offsite.folder, day, file),
            ],
            { input: { text: identity } },
          );
      return day;
    }
    throw new Error("there is no off-site copy to open");
  }

  /** Deletes the days that are past their time. */
  async prune(now: Date): Promise<void> {
    const days = await readdir(this.offsite.folder);
    for (const day of Retention.expiredDays(days, now))
      await rm(join(this.offsite.folder, day), { recursive: true });
  }
}
