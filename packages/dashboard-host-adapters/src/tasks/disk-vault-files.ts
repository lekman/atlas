import type { Dirent } from "node:fs";
import { readdir, realpath, stat } from "node:fs/promises";
import { join, sep } from "node:path";
import type { VaultFiles } from "@atlas/dashboard-host";
import { Utf8Text } from "./utf8-text";

/** The vault on this machine's disk. */
export class DiskVaultFiles implements VaultFiles {
  /** @param vault the vault folder, already resolved */
  constructor(private readonly vault: string) {}

  /** A file's text as strict UTF-8. */
  readText(path: string): Promise<string> {
    return Utf8Text.strict(path);
  }

  /** A file's text with bad UTF-8 replaced. */
  readTextReplacing(path: string): Promise<string> {
    return Utf8Text.replacing(path);
  }

  /** When a file last changed. */
  async modifiedAt(path: string): Promise<Date> {
    return new Date((await stat(path)).mtimeMs);
  }

  /** `(vault / rel).resolve()` when it is a file inside the vault. */
  async detailsFile(
    relative: string,
  ): Promise<{ path: string; modifiedAt: Date } | null> {
    let found: { path: string; modifiedAt: Date } | null = null;
    try {
      const path = await realpath(join(this.vault, relative));
      const facts = await stat(path);
      if (facts.isFile() && path.startsWith(this.vault + sep))
        found = { path, modifiedAt: new Date(facts.mtimeMs) };
    } catch (error) {
      if (!(error instanceof Error && "code" in error)) throw error;
    }
    return found;
  }

  /** os.walk's files, top down, not entering refused folders or following links to folders. */
  async files(enters: (folderName: string) => boolean): Promise<string[]> {
    const out: string[] = [];
    const walk = async (folder: string, prefix: string): Promise<void> => {
      let entries: Dirent[] = [];
      try {
        entries = await readdir(folder, { withFileTypes: true });
      } catch (error) {
        // os.walk passes over a folder it cannot list
        if (!(error instanceof Error && "code" in error)) throw error;
      }
      const folders: string[] = [];
      for (const entry of entries) {
        if (await DiskVaultFiles.isFolder(join(folder, entry.name), entry)) {
          if (enters(entry.name) && !entry.isSymbolicLink())
            folders.push(entry.name);
        } else out.push(prefix + entry.name);
      }
      for (const name of folders)
        await walk(join(folder, name), `${prefix}${name}/`);
    };
    await walk(this.vault, "");
    return out;
  }

  /** Whether os.walk counts the entry as a folder: a folder, or a link to one. */
  private static async isFolder(path: string, entry: Dirent): Promise<boolean> {
    if (entry.isDirectory()) return true;
    if (!entry.isSymbolicLink()) return false;
    let folder = false;
    try {
      folder = (await stat(path)).isDirectory();
    } catch (error) {
      // a broken link is a file to os.walk
      if (!(error instanceof Error && "code" in error)) throw error;
    }
    return folder;
  }
}
