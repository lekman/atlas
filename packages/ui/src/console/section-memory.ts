import { railSections, type Section } from "./sections";

/** Where the console keeps the open section, in this browser only. */
const KEY = "atlas.console.section";

/** The storage to use: the one given, else the browser's, read inside a `try` because reading it can throw. */
const storageOf = <T>(given: T | null | undefined): T | null | undefined =>
  given === undefined
    ? (globalThis.localStorage as unknown as T | undefined)
    : given;

/**
 * Remembers which section the reader had open, so the console opens there
 * again after a reload or a restart. It is a convenience for one viewer:
 * kept in the browser's storage, and Missions when storage is empty,
 * blocked, or holds a section the menu no longer offers. A page with an
 * opaque origin, such as the harness's `about:blank`, throws on the first
 * read of `localStorage`, so the storage is read inside the `try`.
 */
export class SectionMemory {
  /** The section to open with. Without `storage` it reads the browser's; `null` means none. */
  static read(storage?: Pick<Storage, "getItem"> | null): Section {
    try {
      const value = storageOf(storage)?.getItem(KEY);
      return railSections.find((s) => s === value) ?? "missions";
    } catch {
      return "missions";
    }
  }

  /** Keeps the section the reader opened. Without `storage` it writes the browser's; `null` means none. */
  static write(
    section: Section,
    storage?: Pick<Storage, "setItem"> | null,
  ): void {
    try {
      storageOf(storage)?.setItem(KEY, section);
    } catch {
      // Not kept; the section still holds until the page closes.
    }
  }
}
