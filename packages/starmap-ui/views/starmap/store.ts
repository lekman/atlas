import type { StarMapSettings } from "@atlas/starmap";
import type { SettingsStore } from "@atlas/starmap-scene";

/** Where the Star Map's settings are kept, in this browser only. */
const KEY = "atlas-starmap-settings";

/**
 * Keeps the reader's Star Map settings (view, camera, detail, pace and the
 * collapsed panels) in the browser's storage. Storage can be missing or
 * blocked, so every read and write is guarded; then the defaults hold.
 */
export class BrowserSettingsStore implements SettingsStore {
  /** `storage` is the browser's own unless a test hands in another. */
  constructor(
    private readonly storage: () =>
      | Pick<Storage, "getItem" | "setItem">
      | undefined = () => globalThis.localStorage,
  ) {}

  load(): unknown {
    try {
      const text = this.storage()?.getItem(KEY);
      return text ? JSON.parse(text) : null;
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: blocked storage or an unreadable copy reads as no saved view, and the Map starts from the default
    } catch {
      return null;
    }
  }

  save(settings: StarMapSettings): void {
    try {
      this.storage()?.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Not kept; the settings still hold until the page closes.
    }
  }
}
