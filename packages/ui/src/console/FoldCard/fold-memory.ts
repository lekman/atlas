/** The storage to use: the one given, else the browser's, read inside a `try` because reading it can throw. */
const storageOf = <T>(given: T | null | undefined): T | null | undefined =>
  given === undefined
    ? (globalThis.localStorage as unknown as T | undefined)
    : given;

/**
 * Remembers whether the reader opened a folded card, by the card's key, in
 * this browser only. A card is closed by default, and stays closed when
 * storage is empty or blocked; a blocked write keeps the choice until the
 * page closes.
 */
export class FoldMemory {
  /** Whether the card under `key` starts open. Without `storage` it reads the browser's; `null` means none. */
  static read(key: string, storage?: Pick<Storage, "getItem"> | null): boolean {
    try {
      return storageOf(storage)?.getItem(key) === "open";
    } catch {
      return false;
    }
  }

  /** Keeps the reader's choice. Without `storage` it writes the browser's; `null` means none. */
  static write(
    key: string,
    open: boolean,
    storage?: Pick<Storage, "setItem"> | null,
  ): void {
    try {
      storageOf(storage)?.setItem(key, open ? "open" : "closed");
    } catch {
      // Not kept; the choice still holds until the page closes.
    }
  }
}
