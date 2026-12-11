import {
  chmod,
  copyFile,
  mkdir,
  readdir,
  rename,
  stat,
  unlink,
  utimes,
  writeFile,
} from "node:fs/promises";
import type { DashboardFiles } from "@atlas/dashboard-host";
import { Utf8Text } from "./utf8-text";

/** Dashboard.md, its temporary file and its snapshots on this machine's disk. */
export class DiskDashboardFiles implements DashboardFiles {
  /** A file's text as strict UTF-8. */
  read(path: string): Promise<string> {
    return Utf8Text.strict(path);
  }

  /** Writes text as UTF-8. */
  async write(path: string, text: string): Promise<void> {
    await writeFile(path, text, "utf8");
  }

  /** os.replace. */
  async replace(from: string, to: string): Promise<void> {
    await rename(from, to);
  }

  /** The names in a folder; none when it is not there, as glob found none. */
  async names(folder: string): Promise<string[]> {
    let names: string[] = [];
    try {
      names = await readdir(folder);
    } catch (error) {
      // glob finds nothing in a folder it cannot list
      if (!(error instanceof Error && "code" in error)) throw error;
    }
    return names;
  }

  /** mkdir(parents=True, exist_ok=True). */
  async makeFolder(path: string): Promise<void> {
    await mkdir(path, { recursive: true });
  }

  /** shutil.copy2: the bytes, then the mode and the access and modification times. */
  async copyKeepingTimes(from: string, to: string): Promise<void> {
    await copyFile(from, to);
    const facts = await stat(from);
    await chmod(to, facts.mode & 0o7777);
    await utimes(to, facts.atime, facts.mtime);
  }

  /** st_mtime. */
  async modifiedSeconds(path: string): Promise<number> {
    return (await stat(path)).mtimeMs / 1000;
  }

  /** unlink. */
  async remove(path: string): Promise<void> {
    await unlink(path);
  }
}
