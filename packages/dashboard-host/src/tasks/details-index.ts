import { PythonText } from "../core/python-text";
import type { Clock } from "../core/types";
import type { VaultFiles } from "./types";

const FRESH_SECONDS = 300;
const UNKNOWN_SECONDS = 60;

/**
 * tasks_source.py's `details_path`: a task's detailsId is its details
 * page's file name in lower case with hyphens. The index maps each such
 * slug to the page's vault-relative path, and is built again after five
 * minutes, or after one minute when an id is not in it.
 */
export class DetailsIndex {
  private builtAt = 0;
  private index = new Map<string, string>();

  /**
   * @param vault the vault's files
   * @param clock the time, for the index's age
   */
  constructor(
    private readonly vault: VaultFiles,
    private readonly clock: Clock,
  ) {}

  /** `_slug`: lower case, each run of anything but a-z and 0-9 as one hyphen, none at either end. */
  static slug(name: string): string {
    return PythonText.stripOf(
      name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      "-",
    );
  }

  /** Whether the walk enters a folder: not one whose name starts with "." or "_". */
  static enters(folderName: string): boolean {
    return !folderName.startsWith(".") && !folderName.startsWith("_");
  }

  /** The vault-relative path of a task's details page, or null when there is no such page. */
  async path(detailsId: unknown): Promise<string | null> {
    if (typeof detailsId !== "string" || detailsId === "") return null;
    const age = this.clock.now().getTime() / 1000 - this.builtAt;
    if (
      age > FRESH_SECONDS ||
      (!this.index.has(detailsId) && age > UNKNOWN_SECONDS)
    ) {
      this.index = DetailsIndex.build(
        await this.vault.files(DetailsIndex.enters),
      );
      this.builtAt = this.clock.now().getTime() / 1000;
    }
    return this.index.get(detailsId) ?? null;
  }

  /** The index from the walk's files: a page outside Archive/ wins over an archived page of the same name. */
  static build(files: readonly string[]): Map<string, string> {
    const index = new Map<string, string>();
    for (const path of files) {
      const name = path.slice(path.lastIndexOf("/") + 1);
      if (!name.endsWith(".md")) continue;
      const slug = DetailsIndex.slug(name.slice(0, -3));
      const held = index.get(slug);
      if (held === undefined || held.startsWith("Archive/"))
        index.set(slug, path);
    }
    return index;
  }
}
