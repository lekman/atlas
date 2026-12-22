/** Where the console keeps whether the haul's list is open, in this browser only. */
const KEY = "atlas.console.haulDetails";

/** The storage to use: the one given, else the browser's, read inside a `try` because reading it can throw. */
const storageOf = <T>(given: T | null | undefined): T | null | undefined =>
  given === undefined
    ? (globalThis.localStorage as unknown as T | undefined)
    : given;

/**
 * Remembers whether the reader opened the list under the Day's haul. It is
 * closed by default, and stays closed when storage is empty or blocked; a
 * blocked write keeps the choice until the page closes.
 */
export class HaulDetails {
  /** Whether the list starts open. Without `storage` it reads the browser's; `null` means none. */
  static read(storage?: Pick<Storage, "getItem"> | null): boolean {
    try {
      return storageOf(storage)?.getItem(KEY) === "open";
    } catch {
      return false;
    }
  }

  /** Keeps the reader's choice. Without `storage` it writes the browser's; `null` means none. */
  static write(open: boolean, storage?: Pick<Storage, "setItem"> | null): void {
    try {
      storageOf(storage)?.setItem(KEY, open ? "open" : "closed");
    } catch {
      // Not kept; the choice still holds until the page closes.
    }
  }
}
