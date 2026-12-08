/** The part of the browser's storage the console uses. */
export type ConsoleStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The storage given, else the browser's. Called inside a `try`, because reading `localStorage` can throw. */
const storeOf = (given: ConsoleStore | null | undefined) =>
  given === undefined ? globalThis.localStorage : given;

/**
 * Choices one viewer makes in the console, kept in this browser only: the
 * system narrowed to, the triage already saved, and filter switches.
 * Storage can be missing or blocked, and on an opaque origin even reading
 * `localStorage` throws, so every access sits inside a `try`. A choice
 * that is not kept still holds until the page closes.
 */
export class ConsoleStorage {
  /** The system this device last narrowed to. */
  static readonly SCOPE = "atlas-console-scope";
  /** Whether an agent's closed messages show. */
  static readonly CLOSED = "atlas-console-agent-closed";
  /** The triage request whose suggestions this device saved, so its pane stays closed. */
  static readonly TRIAGE_SAVED = "atlas-console-triage-saved";
  /** Whether the agent list hides idle agents. */
  static readonly HIDE_IDLE = "atlas-console-agents-hide-idle";
  /** The agent open in Agents, by id. */
  static readonly AGENT = "atlas-console-agent";
  /** The task open in Missions, by its `taskKey`. */
  static readonly TASK = "atlas-console-task";

  /** A kept text; null when there is none or storage is blocked. Without `storage` it reads the browser's. */
  static readText(key: string, storage?: ConsoleStore | null): string | null {
    try {
      return storeOf(storage)?.getItem(key) || null;
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: blocked storage reads as nothing kept, and the console works without it
    } catch {
      return null;
    }
  }

  /** Keeps a text, or forgets the key for null or an empty text. */
  static keepText(
    key: string,
    value: string | null,
    storage?: ConsoleStore | null,
  ): void {
    try {
      const store = storeOf(storage);
      if (value) store?.setItem(key, value);
      else store?.removeItem(key);
    } catch {
      // Not kept; the choice holds until the page closes.
    }
  }

  /** A kept switch; false when it is off, missing, or storage is blocked. */
  static readFlag(key: string, storage?: ConsoleStore | null): boolean {
    try {
      return storeOf(storage)?.getItem(key) === "1";
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: blocked storage reads as the switch off, and the console works without it
    } catch {
      return false;
    }
  }

  /** Keeps a switch: on is stored, off forgets the key. */
  static keepFlag(
    key: string,
    on: boolean,
    storage?: ConsoleStore | null,
  ): void {
    ConsoleStorage.keepText(key, on ? "1" : null, storage);
  }
}
